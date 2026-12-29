import {ClubMail} from "./certificates/ClubMail";
import {manual,eligible} from "@/lib/clubMail.mjs";
import {listAchievements} from "@/services/achievements";
import {WINNER_PLACES} from "@/lib/certificateRoles";
import {WinnerBoard} from "./certificates/WinnerBoard";
import {winnerPlace,winnerConflict} from "@/lib/certificateRoles";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Award,
  Copy,
  Download,
  QrCode,
  RotateCcw,
  ShieldOff,
  Trash2,
  UserCheck,
  Mail,
  RefreshCw,
  Eye,
  History,
  FileSpreadsheet,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Calendar,
  Clock,
  Sparkles,
  Filter,
  Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

import { CertificateStatusBadge } from "@/components/dashboard/StatusBadge";
import { CertificateQrPreview } from "@/components/admin/CertificateQrPreview";
import { CertificatePreviewDialog } from "@/components/admin/certificates/CertificatePreviewDialog";
import { CertificateDesignSelector } from "@/components/admin/certificates/CertificateDesignSelector";
import { ReissueCertificateDialog } from "@/components/admin/certificates/ReissueCertificateDialog";
import { CertificateAuditDialog } from "@/components/admin/certificates/CertificateAuditDialog";
import { BatchIssueWizard } from "@/components/admin/certificates/BatchIssueWizard";
import { BulkCertificateDistribution } from "@/components/admin/certificates/BulkCertificateDistribution";

import { getAllEventsAdmin } from "@/services/events";
import {
  buildVerificationUrl,
  certificatesToCSV,
  deleteCertificate,
  getAllCertificatesAdmin,
  issueCertificate,
  setCertificateStatus,
  sendCertificateEmail,
  getCertificateAuditLogs,
  updateCertificate,
  type CertificateInput,
} from "@/services/certificates";
import { downloadCertificatePdf } from "@/lib/certificatePdf";
import { DEFAULT_CERTIFICATE_SIGNATORIES } from "@/lib/certificateSignatories";
import { getCertificateSignatoryConfiguration } from "@/services/settings";
import {
  CERTIFICATE_TEAMS,
  ALL_ROLES,
  findRolePreset,
  getDefaultRecipientCategory,
  renderContributionBlurb,
} from "@/lib/certificateRoles";
import { formatEventDate, extractDateOnly } from "@/lib/dates";
import { downloadQrSvg } from "@/lib/qr";
import { CERTIFICATE_CATEGORIES, getCertificateCategoryLabel } from "@/lib/certificateCategories";
import type { Certificate, CertificateCategory, CertificateEmailStatus } from "@/types";

const STANDARD_CERTIFICATE_TYPES = [
  "Certificate of Participation",
  "Certificate of Appreciation",
  "Certificate of Achievement",
  "Certificate of Recognition",
];

const INITIAL_FORM = {
  recipient_name: "",
  recipient_email: "",
  recipient_category: "participant" as CertificateCategory,
  role_id: "participant",
  role: "Active Participant",
  team: "Participants",
  custom_title: "CERTIFICATE OF PARTICIPATION",
  certificate_type: "Certificate of Participation",
  template_key: "participant-emerald",
  contribution_summary: "",
  organizer_organization: "Unstop Igniters Club, SRM AP",
  issue_date: new Date().toISOString().slice(0, 10),
  override_confirmed: false,
  override_reason: "",
  auto_email: true,
};

function downloadTextFile(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function CertificatesPanel({ createdBy }: { createdBy: string | null }) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"directory" | "distribution" | "mail" | "single" | "batch" | "logs">("directory");
  const [eventId, setEventId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "issued" | "revoked">("all");
  const [emailStatusFilter, setEmailStatusFilter] = useState<"all" | CertificateEmailStatus>("all");

  // Selection state for batch actions
  const [selectedCertIds, setSelectedCertIds] = useState<Set<string>>(new Set());

  // Form state for single issue
  const [form, setForm] = useState(INITIAL_FORM);

  // Dialog targets
  const [previewTarget, setPreviewTarget] = useState<Certificate | null>(null);
  const [reissueTarget, setReissueTarget] = useState<Certificate | null>(null);
  const [auditTarget, setAuditTarget] = useState<Certificate | null>(null);
  const [qrTarget, setQrTarget] = useState<Certificate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Certificate | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<Certificate | null>(null);
  const [revokeReason, setRevokeReason] = useState("");

  const { data: events } = useQuery({
    queryKey: ["events-admin"],
    queryFn: getAllEventsAdmin,
  });
  const { data: certificateSignatories = DEFAULT_CERTIFICATE_SIGNATORIES } = useQuery({
    queryKey: ["certificate-signatories"],
    queryFn: getCertificateSignatoryConfiguration,
  });

  const {
    data: certificates,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["certificates-admin", eventId],
    queryFn: () =>
      getAllCertificatesAdmin(eventId && eventId !== "all-events" ? eventId : undefined),
  });

  const { data: allAuditLogs } = useQuery({
    queryKey: ["all-certificate-audit-logs"],
    queryFn: () => getCertificateAuditLogs(),
    enabled: activeTab === "logs",
  });

  const selectedEvent = useMemo(
    () => events?.find((e) => e.id === eventId) ?? null,
    [events, eventId]
  );

  const storedEventDay = useMemo(() => {
    return extractDateOnly(selectedEvent?.eventDate);
  }, [selectedEvent]);

  const currentIssueDay = useMemo(() => {
    return form.issue_date ? extractDateOnly(form.issue_date) : extractDateOnly(new Date().toISOString());
  }, [form.issue_date]);

  const isIssueBeforeEvent = Boolean(storedEventDay && currentIssueDay && currentIssueDay < storedEventDay);
  const isEventUpcoming = Boolean(storedEventDay && storedEventDay > (extractDateOnly(new Date().toISOString()) || ""));

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["certificates-admin"] });
    void queryClient.invalidateQueries({ queryKey: ["all-certificate-audit-logs"] });
  };

  const categoryMutation = useMutation({
    mutationFn: ({ id, category }: { id: string; category: CertificateCategory }) =>
      updateCertificate(id, { recipient_category: category }),
    onSuccess: () => {
      invalidate();
      toast.success("Certificate category saved.");
    },
    onError: (error: unknown) => toast.error(error instanceof Error ? error.message : "Could not save certificate category."),
  });

  // Filtered certificates
  const filteredCertificates = useMemo(() => {
    return (certificates || []).filter((cert) => {
      if (statusFilter !== "all" && cert.status !== statusFilter) return false;
      if (emailStatusFilter !== "all" && cert.emailStatus !== emailStatusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = cert.recipientName.toLowerCase().includes(q);
        const matchesEmail = (cert.recipientEmail || "").toLowerCase().includes(q);
        const matchesNumber = cert.certificateNumber.toLowerCase().includes(q);
        const matchesRole = (cert.role || "").toLowerCase().includes(q);
        const matchesEvent = (cert.eventTitle || "").toLowerCase().includes(q);
        if (!matchesName && !matchesEmail && !matchesNumber && !matchesRole && !matchesEvent) {
          return false;
        }
      }
      return true;
    });
  }, [certificates, statusFilter, emailStatusFilter, searchQuery]);

  // Overall system statistics
  const stats = useMemo(() => {
    const list = certificates ?? [];
    return {
      total: list.length,
      issued: list.filter((c) => c.status === "issued").length,
      revoked: list.filter((c) => c.status === "revoked").length,
      emailSent: list.filter((c) => c.emailStatus === "sent").length,
      emailPending: list.filter((c) => c.emailStatus === "pending" || c.emailStatus === "sending").length,
      emailFailed: list.filter((c) => c.emailStatus === "failed").length,
      totalDownloads: list.reduce((sum, c) => sum + (c.downloadCount || 0), 0),
    };
  }, [certificates]);

  // Handle Role selection and auto-filling
  const changeEvent=(id:string)=>{
    setEventId(id);
    setSelectedCertIds(new Set());
    setForm({...INITIAL_FORM,issue_date:form.issue_date,auto_email:form.auto_email});
    if (form.recipient_category==="winner") selectWinner();
  };
  const rank = winnerPlace(form.role_id);
  const conflict=winnerConflict(certificates??[],form.role,form.recipient_category);
  const {data:results=[]}=useQuery({queryKey:["achievements"],queryFn:()=>listAchievements(),enabled:!!selectedEvent});
  const handleRoleSelect = (roleId: string) => {
    const preset = findRolePreset(roleId);
    if (!preset) return;

    const position=WINNER_PLACES.findIndex(place=>place.id===roleId)+1;
    const matches=results.filter(row=>row.event_id===eventId && row.rank===position);
    const eventName = selectedEvent?.title || "Unstop Igniters Club Event";
    const blurb = renderContributionBlurb(preset.contributionTemplate, {
      eventTitle: eventName,
      recipientName: form.recipient_name || "the recipient",
      role: preset.name,
      team: preset.team,
    });

    const category = getDefaultRecipientCategory(preset.id) || form.recipient_category;
    const isAppreciationPreset = preset.defaultTitle.includes("APPRECIATION") || preset.id === "participant-appreciation";
    const isParticipantOnly = (category === "participant" || category === "winner") && !isAppreciationPreset;
    const defaultTemplate = isParticipantOnly ? "participant-emerald" : "organizer-forest";

    setForm((prev) => ({
      ...prev,
      ...(position && prev.role_id!==roleId ? {recipient_name:matches.length===1?matches[0].student_name:"",recipient_email:""}:{}),
      role_id: preset.id,
      recipient_category: category,
      role: preset.name,
      team: preset.team,
      custom_title: preset.defaultTitle,
      certificate_type: preset.defaultCertificateType,
      template_key: defaultTemplate,
      contribution_summary: blurb,
    }));
  };

  const handlePreviewDraft = (templateKey: string) => {
    const draftCertificate: Certificate = {
      id: "draft-preview",
      certificateNumber: "UIC-DRAFT-PREVIEW",
      verificationToken: "0123456789abcdef0123456789abcdef",
      certificateType: form.certificate_type || "Certificate of Participation",
      recipientCategory: form.recipient_category || "participant",
      status: "issued",
      issueDate: form.issue_date || new Date().toISOString().split("T")[0],
      recipientName: form.recipient_name || "Recipient Name",
      recipientEmail: form.recipient_email || null,
      recipientUserId: null,
      organizerName: "Unstop Igniters Club",
      organizerOrganization: form.organizer_organization || "Unstop Igniters Club, SRM AP",
      signerName: certificateSignatories.facultyCoordinator.printedName,
      signerDesignation: certificateSignatories.facultyCoordinator.designation,
      signerSignatureUrl: certificateSignatories.facultyCoordinator.signaturePath,
      signer2Name: certificateSignatories.president.printedName,
      signer2Designation: certificateSignatories.president.designation,
      signer2SignatureUrl: certificateSignatories.president.signaturePath,
      certificateFileUrl: null,
      pdfUrl: null,
      revisionOf: null,
      participationStart: null,
      participationEnd: null,
      eventId: eventId || "draft-event",
      role: form.role || null,
      team: form.team || null,
      contributionSummary: form.contribution_summary || null,
      skills: null,
      customTitle: form.custom_title || null,
      specialRecognition: null,
      templateKey: templateKey || form.template_key,
      emailStatus: "pending",
      emailSentAt: null,
      emailError: null,
      downloadCount: 0,
      createdAt: new Date().toISOString(),
      eventTitle: selectedEvent?.title || "UIC Event",
      eventDate: selectedEvent?.eventDate || new Date().toISOString(),
      eventVenue: selectedEvent?.venue || "SRM University–AP",
      eventIsOnline: selectedEvent?.isOnline || false,
      eventCategory: selectedEvent?.category?.name ?? null,
    };
    setPreviewTarget(draftCertificate);
  };

  // Single issue mutation
  const issueOneMutation = useMutation({
    mutationFn: async () => {
      if (!selectedEvent) throw new Error("Select an event first.");
      if (conflict) throw new Error(conflict);
      if (rank) {
        const problem=winnerConflict(await getAllCertificatesAdmin(eventId),form.role,form.recipient_category);
        if(problem)throw new Error(problem);
      }
      if (!form.recipient_name.trim()) throw new Error("Enter the recipient's name.");

      const eventDateRaw = selectedEvent?.eventDate;
      const storedEventDay = extractDateOnly(eventDateRaw);
      const currentIssueDay = form.issue_date ? extractDateOnly(form.issue_date) : extractDateOnly(new Date().toISOString());
      const isIssueBeforeEvent = Boolean(storedEventDay && currentIssueDay && currentIssueDay < storedEventDay);
      const isParticipantCategory = form.recipient_category === "participant" || form.recipient_category === "winner";

      if (isIssueBeforeEvent && isParticipantCategory) {
        if (!form.override_confirmed || !form.override_reason.trim()) {
          throw new Error(
            `This participant certificate issue date (${currentIssueDay}) is dated before the event (${storedEventDay}). Adjust the issue date to on or after the event date, or record an authorized administrator override reason.`
          );
        }
      }

      const cert = await issueCertificate(
        {
          event_id: eventId,
          recipient_name: form.recipient_name,
          recipient_email: form.recipient_email || null,
          recipient_category: form.recipient_category,
          role: form.role,
          team: form.team,
          custom_title: form.custom_title,
          certificate_type: form.certificate_type,
          template_key: form.template_key,
          contribution_summary: form.contribution_summary,
          organizer_organization: form.organizer_organization,
          issue_date: form.issue_date || null,
          date_override: isIssueBeforeEvent && form.override_confirmed && form.override_reason.trim() ? {
            reason: form.override_reason.trim(),
            confirmed: true,
          } : null,
        },
        createdBy
      );

      // Auto-email if toggled
      if (form.auto_email && form.recipient_email) {
        try {
          await sendCertificateEmail(cert);
          toast.success(`Issued #${cert.certificateNumber} and dispatched email!`);
        } catch (error) {
          const reason = error instanceof Error ? ` ${error.message}` : "";
          toast.warning(`Issued #${cert.certificateNumber}, but email failed. You can retry it from the certificate list.${reason}`);
        }
      } else {
        toast.success(`Issued #${cert.certificateNumber}`);
      }

      return cert;
    },
    onSuccess: (cert) => {
      setForm((prev) => ({
        ...prev,
        recipient_name: "",
        recipient_email: "",
      }));
      if (rank) selectWinner();
      setPreviewTarget(cert);
      invalidate();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to issue certificate.");
    },
  });

  // Send single email mutation
  const sendEmailMutation = useMutation({
    mutationFn: async (cert: Certificate) => {
      return sendCertificateEmail(cert);
    },
    onSuccess: (res) => {
      toast.success(res.message);
      invalidate();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Email delivery failed.");
      invalidate();
    },
  });

  // Revoke with reason mutation
  const revokeMutation = useMutation({
    mutationFn: async () => {
      if (!revokeTarget) return;
      if (!revokeReason.trim()) throw new Error("Please state a reason for revoking.");
      await setCertificateStatus(revokeTarget.id, "revoked", revokeReason.trim(), createdBy);
    },
    onSuccess: () => {
      toast.success("Certificate revoked and logged in audit trail.");
      setRevokeTarget(null);
      setRevokeReason("");
      invalidate();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to revoke certificate.");
    },
  });

  // Restore status mutation
  const restoreMutation = useMutation({
    mutationFn: async (id: string) => {
      await setCertificateStatus(id, "issued", "Restored by admin", createdBy);
    },
    onSuccess: () => {
      toast.success("Certificate restored to active status.");
      invalidate();
    },
  });

  // Delete mutation
  const removeCertificate = useMutation({
    mutationFn: (id: string) => deleteCertificate(id),
    onSuccess: () => {
      toast.success("Certificate permanently deleted.");
      setDeleteTarget(null);
      invalidate();
    },
    onError: () => toast.error("Failed to delete the certificate."),
  });

  // Export CSV
  const handleExportCsv = () => {
    const list = selectedCertIds.size > 0
      ? (certificates || []).filter((c) => selectedCertIds.has(c.id))
      : filteredCertificates;

    if (!list.length) {
      toast.info("No certificates to export.");
      return;
    }
    const csv = certificatesToCSV(list);
    downloadTextFile(csv, `uic-certificates-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv");
    toast.success(`Exported ${list.length} certificate record(s) to CSV.`);
  };

  // Toggle selection
  const toggleSelectAll = () => {
    if (selectedCertIds.size === filteredCertificates.length) {
      setSelectedCertIds(new Set());
    } else {
      setSelectedCertIds(new Set(filteredCertificates.map((c) => c.id)));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedCertIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  function selectWinner(){
    setForm(prev=>({...prev,recipient_category:"winner",role_id:"",role:"",team:"Winners",custom_title:"CERTIFICATE OF ACHIEVEMENT",certificate_type:"Certificate of Achievement",contribution_summary:"",template_key:"participant-emerald"}));
  }
  const board=selectedEvent && (isError?<p role="alert">Could not load placements. Refresh before issuing.</p>:isLoading?<p role="status">Loading placements…</p>:<WinnerBoard eventName={selectedEvent.title} certificates={certificates||[]} selection={activeTab==="single"?form.role_id:""} onView={setPreviewTarget} onChoose={role=>{handleRoleSelect(role);setActiveTab("single")}}/>);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h2 className="text-2xl font-bold tracking-tight">Certificate management</h2>
        <p className="text-sm text-muted-foreground">{selectedEvent?.title||"All events"} · Issuance and delivery</p></div>
        <Button className="gap-2" onClick={()=>{setActiveTab("single"); if(form.recipient_category!=="winner")selectWinner()}}><Award size={17}/>Top 5 awards</Button>
      </div>
      {/* Executive Header & KPI Metrics */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Card className="p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Total Certificates
          </p>
          <p className="text-2xl font-black text-foreground mt-0.5">{stats.total}</p>
        </Card>

        <Card className="p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Active / Issued
          </p>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
            {stats.issued}
          </p>
        </Card>

        <Card className="p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            Revoked
          </p>
          <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-0.5">
            {stats.revoked}
          </p>
        </Card>

        <Card className="p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Emails accepted
          </p>
          <p className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-0.5">
            {stats.emailSent}
          </p>
        </Card>

        <Card className="p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Email Pending/Failed
          </p>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-0.5">
            {stats.emailPending + stats.emailFailed}
          </p>
        </Card>

        <Card className="p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Total Downloads
          </p>
          <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-0.5">
            {stats.totalDownloads}
          </p>
        </Card>
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "directory" | "distribution" | "mail" | "single" | "batch" | "logs")} className="space-y-4">
        <TabsList className="flex w-full h-auto flex-wrap justify-start gap-1 p-1.5">
          <TabsTrigger value="directory" className="gap-2 text-xs sm:text-sm font-semibold">
            <Award className="h-4 w-4" />
            Registry
          </TabsTrigger>
          <TabsTrigger value="mail" className="gap-2"><Mail size={16}/>Personalized email</TabsTrigger>
          <TabsTrigger value="distribution" className="gap-2 text-xs sm:text-sm font-semibold">
            <Mail className="h-4 w-4" />
            Bulk Distribution
          </TabsTrigger>
          <TabsTrigger value="single" className="gap-2 text-xs sm:text-sm font-semibold">
            <Sparkles className="h-4 w-4" />
            Issue Single
          </TabsTrigger>
          <TabsTrigger value="batch" className="gap-2 text-xs sm:text-sm font-semibold">
            <FileSpreadsheet className="h-4 w-4" />
            Batch / CSV
          </TabsTrigger>
          <TabsTrigger value="logs" className="gap-2 text-xs sm:text-sm font-semibold">
            <History className="h-4 w-4" />
            Audit & Email Logs
          </TabsTrigger>
        </TabsList>

        {/* ================= TAB 1: REGISTRY & DIRECTORY ================= */}
        <TabsContent value="directory" className="space-y-4">{board}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold">Certificate Registry</CardTitle>
                  <CardDescription>
                    Search, verify, download vector PDFs, resend emails, or reissue records.
                  </CardDescription>
                </div>

                {/* Filter and Action Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    value={eventId || "all-events"}
                    onValueChange={(val) => changeEvent(val === "all-events" ? "" : val)}
                  >
                    <SelectTrigger className="w-[200px] h-9 text-xs">
                      <SelectValue placeholder="All Events" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all-events">All Events</SelectItem>
                      {events?.map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 h-9 text-xs"
                    onClick={handleExportCsv}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </Button>

                  {selectedCertIds.size > 0 && (
                    <Button
                      size="sm"
                      className="gap-1.5 h-9 text-xs bg-gradient-to-r from-blue-600 to-indigo-700 text-white"
                      onClick={() => setActiveTab("distribution")}
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Email Selected ({selectedCertIds.size})
                    </Button>
                  )}
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div className="grid gap-2 pt-3 sm:grid-cols-3">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search recipient, email, role, ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 h-9 text-xs"
                  />
                </div>

                <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | "issued" | "revoked")}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Status Filter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="issued">Valid / Issued</SelectItem>
                    <SelectItem value="revoked">Revoked</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={emailStatusFilter} onValueChange={(v) => setEmailStatusFilter(v as "all" | CertificateEmailStatus)}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Email Status Filter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Email Statuses</SelectItem>
                    <SelectItem value="sent">Provider accepted</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent>
              {isLoading ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  Loading certificate registry…
                </div>
              ) : isError ? (
                <div className="py-12 text-center text-sm text-destructive">
                  Could not load certificates from database.
                </div>
              ) : !filteredCertificates.length ? (
                <div className="py-12 text-center text-sm text-muted-foreground border rounded-lg border-dashed">
                  No matching certificates found in the registry.
                </div>
              ) : (
                <div className="overflow-x-auto border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10">
                          <Checkbox
                            checked={
                              selectedCertIds.size === filteredCertificates.length &&
                              filteredCertificates.length > 0
                            }
                            onCheckedChange={toggleSelectAll}
                          />
                        </TableHead>
                        <TableHead>Certificate ID</TableHead>
                        <TableHead>Recipient</TableHead>
                        <TableHead>Role & Team</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Event</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCertificates.map((cert) => (
                        <TableRow key={cert.id}>
                          <TableCell>
                            <Checkbox
                              checked={selectedCertIds.has(cert.id)}
                              onCheckedChange={() => toggleSelectOne(cert.id)}
                            />
                          </TableCell>
                          <TableCell className="font-mono text-xs font-semibold">
                            {cert.certificateNumber}
                          </TableCell>
                          <TableCell>
                            <div className="text-xs font-medium text-foreground">
                              {cert.recipientName}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {cert.recipientEmail || "No email"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-0.5">
                              <span className="text-xs font-semibold text-primary">
                                {cert.role || cert.certificateType}
                              </span>
                              {cert.team && (
                                <span className="text-[10px] text-muted-foreground">
                                  {cert.team}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Select
                              value={cert.recipientCategory || "needs-review"}
                              onValueChange={(value) => categoryMutation.mutate({ id: cert.id, category: value as CertificateCategory })}
                            >
                              <SelectTrigger className={`h-7 w-[145px] text-[10px] ${!cert.recipientCategory ? "border-destructive text-destructive" : ""}`} aria-label={`Recipient category for ${cert.recipientName}`}>
                                <SelectValue placeholder={getCertificateCategoryLabel(cert.recipientCategory)} />
                              </SelectTrigger>
                              <SelectContent>
                                {!cert.recipientCategory && <SelectItem value="needs-review" disabled>Needs review</SelectItem>}
                                {CERTIFICATE_CATEGORIES.map((category) => (
                                  <SelectItem key={category.value} value={category.value}>{category.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-[140px] truncate">
                            {cert.eventTitle || "—"}
                          </TableCell>
                          <TableCell>
                            <CertificateStatusBadge status={cert.status} />
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                cert.emailStatus === "sent"
                                  ? "default"
                                  : cert.emailStatus === "failed"
                                  ? "destructive"
                                  : "secondary"
                              }
                              className="text-[10px] uppercase font-semibold"
                            >
                              {manual(cert.certificateNumber) ? "Mailed manually" : cert.emailStatus === "sent" ? "Accepted" : cert.emailStatus}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end items-center gap-1">
                              {/* Live Preview Button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-indigo-600 hover:text-indigo-700"
                                onClick={() => setPreviewTarget(cert)}
                                title="Live Certificate Preview"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Button>

                              {/* Download PDF Button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-emerald-600 hover:text-emerald-700"
                                onClick={async () => {
                                  try {
                                    await downloadCertificatePdf({
                                      certificateNumber: cert.certificateNumber,
                                      verificationToken: cert.verificationToken,
                                      recipientName: cert.recipientName,
                                      eventTitle: cert.eventTitle || "UIC Event",
                                      eventDate: cert.eventDate,
                                      eventVenue: cert.eventVenue,
                                      eventIsOnline: cert.eventIsOnline,
                                      certificateType: cert.certificateType,
                                      recipientCategory: cert.recipientCategory,
                                      customTitle: cert.customTitle,
                                      role: cert.role,
                                      team: cert.team,
                                      contributionSummary: cert.contributionSummary,
                                      specialRecognition: cert.specialRecognition,
                                      organizerOrganization: cert.organizerOrganization,
                                      signerName: cert.signerName,
                                      signerDesignation: cert.signerDesignation,
                                      signerSignatureUrl: cert.signerSignatureUrl,
                                      signer2Name: cert.signer2Name,
                                      signer2Designation: cert.signer2Designation,
                                      signer2SignatureUrl: cert.signer2SignatureUrl,
                                      issueDate: cert.issueDate,
                                      themeKey: cert.templateKey,
                                    });
                                    toast.success(`Downloaded PDF for ${cert.recipientName}`);
                                  } catch {
                                    toast.error("Failed to generate PDF.");
                                  }
                                }}
                                title="Download Official PDF"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </Button>

                              {/* Send Email Button */}
                              {cert.recipientEmail && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-blue-600 hover:text-blue-700"
                                  onClick={() => sendEmailMutation.mutate(cert)}
                                  disabled={sendEmailMutation.isPending || !eligible(cert)}
                                  title={cert.emailStatus === "failed" ? "Retry certificate email" : cert.emailStatus === "sent" ? "Accepted by provider" : "Send certificate email"}
                                >
                                  <Mail className="h-3.5 w-3.5" />
                                </Button>
                              )}

                              {/* Reissue Button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-amber-600 hover:text-amber-700"
                                onClick={() => setReissueTarget(cert)}
                                title="Reissue Certificate"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </Button>

                              {/* Audit Logs Button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground"
                                onClick={() => setAuditTarget(cert)}
                                title="Audit & Email Logs"
                              >
                                <History className="h-3.5 w-3.5" />
                              </Button>

                              {/* QR Code Button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground"
                                onClick={() => setQrTarget(cert)}
                                title="QR Code Preview"
                              >
                                <QrCode className="h-3.5 w-3.5" />
                              </Button>

                              {/* Revoke / Restore Button */}
                              {cert.status === "issued" ? (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-rose-600"
                                  onClick={() => setRevokeTarget(cert)}
                                  title="Revoke Certificate"
                                >
                                  <ShieldOff className="h-3.5 w-3.5" />
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-emerald-600"
                                  onClick={() => restoreMutation.mutate(cert.id)}
                                  title="Restore Certificate"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                </Button>
                              )}

                              {/* Delete Button */}
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive"
                                onClick={() => setDeleteTarget(cert)}
                                title="Delete Record"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="mail" forceMount className="data-[state=inactive]:hidden">
          <ClubMail eventId={eventId} events={events||[]} certificates={certificates||[]} results={results} changeEvent={changeEvent} onComplete={invalidate}/>
        </TabsContent>
        <TabsContent value="distribution" className="space-y-4">
          <BulkCertificateDistribution
            certificates={(certificates || []).filter((certificate) => selectedCertIds.has(certificate.id))}
            onComplete={invalidate}
          />
        </TabsContent>

        {/* ================= TAB 2: ISSUE SINGLE CERTIFICATE ================= */}
        <TabsContent value="single" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold">
                Issue a certificate
              </CardTitle>
              <CardDescription>
                Select an event, check the recipient and preview the award before issuing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Event Picker */}
              <div className="space-y-2">
                <Label>Event *</Label>
                <Select value={eventId} onValueChange={changeEvent}>
                  <SelectTrigger className="max-w-md">
                    <SelectValue placeholder="Choose an event" />
                  </SelectTrigger>
                  <SelectContent>
                    {events?.map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {board}
              {!selectedEvent && form.recipient_category==="winner" && <p className="rounded-xl bg-muted p-4 text-sm">Choose an event to see available placements.</p>}
              {/* Recipient Details */}
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="single-name">Recipient Full Name *</Label>
                  <Input
                    id="single-name"
                    value={form.recipient_name}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, recipient_name: e.target.value }));
                    }}
                    placeholder="e.g. Aryan Gupta"
                  />
                </div>

                <div>
                  <Label htmlFor="single-email">Recipient Email Address</Label>
                  <Input
                    id="single-email"
                    type="email"
                    value={form.recipient_email}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, recipient_email: e.target.value }));
                    }}
                    placeholder="e.g. aryan@srmap.edu.in"
                  />
                </div>

                <div>
                  <Label htmlFor="single-category">Verified Recipient Category *</Label>
                  <Select
                    value={form.recipient_category}
                    onValueChange={(value) => {
                      const cat = value as typeof form.recipient_category;
                      if(cat==="winner")return selectWinner();
                      if(cat==="participant")return handleRoleSelect("participant");
                      const preset=ALL_ROLES.find(p=>getDefaultRecipientCategory(p.id)===cat);
                      if(preset)return handleRoleSelect(preset.id);
                      setForm(prev=>({...prev,recipient_category:cat,role_id:"",role:"",team:"",contribution_summary:"",certificate_type:"Certificate of Appreciation",custom_title:"CERTIFICATE OF APPRECIATION",template_key:"organizer-forest"}));
                    }}
                  >
                    <SelectTrigger id="single-category">
                      <SelectValue placeholder="Choose category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="participant">Participant</SelectItem>
                      <SelectItem value="winner">Winner</SelectItem>
                      <SelectItem value="organizer">Organizer</SelectItem>
                      <SelectItem value="volunteer">Volunteer</SelectItem>
                      <SelectItem value="team_member">Team member</SelectItem>
                      <SelectItem value="faculty_coordinator">Faculty coordinator</SelectItem>
                      <SelectItem value="mentor">Mentor</SelectItem>
                      <SelectItem value="speaker">Speaker</SelectItem>
                      <SelectItem value="judge">Judge</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="single-cert-type">Certificate Type *</Label>
                  <Select
                    value={form.certificate_type}
                    disabled={form.recipient_category==="winner"}
                    onValueChange={(value) => {
                      const eventTitle = selectedEvent?.title || "the event";
                      const isAppreciation = value === "Certificate of Appreciation";
                      const isParticipation = value === "Certificate of Participation";
                      const isAchievement = value === "Certificate of Achievement";
                      const isRecognition = value === "Certificate of Recognition";

                      const newTitle = isAppreciation
                        ? "CERTIFICATE OF APPRECIATION"
                        : isAchievement
                        ? "CERTIFICATE OF ACHIEVEMENT"
                        : isRecognition
                        ? "CERTIFICATE OF RECOGNITION"
                        : "CERTIFICATE OF PARTICIPATION";

                      const newTemplate = isAppreciation
                        ? "organizer-forest"
                        : isParticipation
                        ? "participant-emerald"
                        : form.template_key;

                      let newSummary = form.contribution_summary;
                      if (isAppreciation && (!newSummary || newSummary.includes("For actively participating"))) {
                        newSummary = `In recognition of outstanding performance, creativity, initiative, and dedication demonstrated during ${eventTitle}. Your valuable contribution and enthusiasm are sincerely appreciated by Unstop Igniters Club, SRM University–AP.`;
                      } else if (isParticipation && (!newSummary || newSummary.includes("In recognition of outstanding performance"))) {
                        newSummary = `For actively participating and demonstrating commendable enthusiasm, technical curiosity, and collaborative spirit in ${eventTitle}.`;
                      }

                      setForm((prev) => ({
                        ...prev,
                        certificate_type: value,
                        custom_title: newTitle,
                        template_key: newTemplate,
                        contribution_summary: newSummary,
                      }));
                    }}
                  >
                    <SelectTrigger id="single-cert-type">
                      <SelectValue placeholder="Choose certificate type" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from(new Set([...STANDARD_CERTIFICATE_TYPES,form.certificate_type])).map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="single-issue-date">Certificate Issue Date *</Label>
                  <Input
                    id="single-issue-date"
                    type="date"
                    value={form.issue_date}
                    onChange={(e) => setForm((prev) => ({ ...prev, issue_date: e.target.value }))}
                  />
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Intended calendar issuance date in SRM University–AP institutional timezone.
                  </p>
                </div>

                <div className="flex flex-col justify-center space-y-1 rounded-lg border bg-muted/30 p-3">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    Stored Event Date
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {storedEventDay ? formatEventDate(storedEventDay) : "No event selected"}
                    </span>
                    {storedEventDay && (
                      <Badge variant={isEventUpcoming ? "secondary" : "outline"} className="text-[10px]">
                        {isEventUpcoming ? "Upcoming" : "Concluded"}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {/* Date Discrepancy & Controlled Admin Override Banner */}
              {isIssueBeforeEvent && (
                <div className="rounded-xl border border-amber-300 bg-amber-50/80 dark:border-amber-900/60 dark:bg-amber-950/20 p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                        Date Chronology Warning: Issue Date ({currentIssueDay}) is dated before Event Date ({storedEventDay})
                      </p>
                      <p className="text-xs text-amber-800/90 dark:text-amber-300/80">
                        {isEventUpcoming
                          ? "This event has not yet taken place. Participant certificates cannot claim completed attendance or performance prior to the event unless an authorized administrator exception is recorded."
                          : "The certificate issue date is recorded before the official event date. Please confirm the issue date or document an authorized administrator override."}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-amber-200 dark:border-amber-900/40">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="text-xs bg-white hover:bg-amber-100/60 dark:bg-amber-900/40 text-amber-900 dark:text-amber-100 border-amber-300 dark:border-amber-800"
                      onClick={() => setForm((prev) => ({ ...prev, issue_date: storedEventDay || prev.issue_date }))}
                    >
                      Set Issue Date to Event Date ({storedEventDay})
                    </Button>
                  </div>

                  <div className="rounded-lg border border-amber-200/80 bg-white/70 dark:bg-amber-950/40 p-3 space-y-2.5">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="override-date-check"
                        checked={form.override_confirmed}
                        onCheckedChange={(checked) => setForm((prev) => ({ ...prev, override_confirmed: Boolean(checked) }))}
                      />
                      <Label htmlFor="override-date-check" className="text-xs font-semibold cursor-pointer">
                        Authorize Advance Recognition Exception (Admin Override)
                      </Label>
                    </div>
                    {form.override_confirmed && (
                      <div className="space-y-1 pl-6">
                        <Label htmlFor="override-reason-input" className="text-[11px] font-medium text-muted-foreground">
                          Override Justification / Reason * (Recorded in official audit log)
                        </Label>
                        <Input
                          id="override-reason-input"
                          value={form.override_reason}
                          onChange={(e) => setForm((prev) => ({ ...prev, override_reason: e.target.value }))}
                          placeholder="e.g. Authorized advance appreciation for milestone contest performance"
                          className="text-xs h-8"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Role & Team Selector */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm font-bold text-foreground flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" />
                      {form.recipient_category==="winner"?"Award details":"Role and contribution"}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      The selected role sets the title, design and citation.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="single-role-select">{form.recipient_category==="winner"?"Winner placement":"Select specific role"}</Label>
                    <Select value={form.role_id} onValueChange={handleRoleSelect}>
                      <SelectTrigger id="single-role-select" className="w-full">
                        <SelectValue placeholder="Select role preset" />
                      </SelectTrigger>
                      <SelectContent>
                        {CERTIFICATE_TEAMS.map(group=>({...group,roles:group.roles.filter(r=>(form.recipient_category==="winner")===(getDefaultRecipientCategory(r.id)==="winner"))})).filter(group=>group.roles.length).map((group) => (
                          <div key={group.id}>
                            <p className="px-2 py-1.5 text-[10px] font-bold uppercase text-primary">
                              {group.name}
                            </p>
                            {group.roles.map((r) => (
                              <SelectItem key={r.id} value={r.id}>
                                {r.name}
                              </SelectItem>
                            ))}
                          </div>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Certificate Design Selection Section */}
                  <div className="pt-2">
                    {form.recipient_category==="winner" ? <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5">
                      <div><p className="text-xs font-bold uppercase tracking-widest text-primary">Winner certificate</p>
                      <p className="mt-1 text-lg font-semibold">{form.role||"Choose a placement"}</p>
                      <p className="text-sm text-muted-foreground">{form.recipient_name||"Recipient pending"} · {selectedEvent?.title||"Select an event"}</p></div>
                      <Button type="button" variant="outline" disabled={!form.role||!selectedEvent} onClick={()=>handlePreviewDraft(form.template_key)}>Preview PDF</Button>
                    </div> : <CertificateDesignSelector
                      selectedTemplate={form.template_key}
                      recipientCategory={form.recipient_category}
                      onSelectTemplate={(templateKey) => setForm((prev) => ({ ...prev, template_key: templateKey }))}
                      onPreviewTemplate={handlePreviewDraft}
                    />}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="single-custom-title">Certificate Title (Override)</Label>
                    <Input
                      id="single-custom-title" readOnly={!!rank}
                      value={form.custom_title}
                      onChange={(e) => setForm((prev) => ({ ...prev, custom_title: e.target.value }))}
                      placeholder="e.g. CERTIFICATE OF APPRECIATION"
                    />
                  </div>

                  <div>
                    <Label htmlFor="single-team">Assigned Team / Department</Label>
                    <Input
                      id="single-team"
                      value={form.team}
                      onChange={(e) => setForm((prev) => ({ ...prev, team: e.target.value }))}
                      placeholder="e.g. Technical Team"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="single-summary">Contribution Citation / Appreciation Summary</Label>
                  <Textarea
                    id="single-summary"
                    rows={3}
                    value={form.contribution_summary}
                    onChange={(e) => setForm((prev) => ({ ...prev, contribution_summary: e.target.value }))}
                    placeholder="Enter the official recognition citation blurb..."
                  />
                </div>
              </div>

              {/* Signatories */}
              <div className="grid gap-4 md:grid-cols-2 pt-2 border-t">
                <div className="space-y-3">
                  <img src={certificateSignatories.facultyCoordinator.signaturePath} alt="Faculty Coordinator signature" className="h-10 w-36 object-contain" />
                  <p className="text-xs font-bold uppercase text-primary tracking-wider">Faculty Coordinator</p>
                  <p className="text-sm font-semibold">{certificateSignatories.facultyCoordinator.printedName}</p>
                  <p className="text-xs text-muted-foreground">{certificateSignatories.facultyCoordinator.designation}</p>
                </div>

                <div className="space-y-3">
                  <img src={certificateSignatories.president.signaturePath} alt="President signature" className="h-10 w-36 object-contain" />
                  <p className="text-xs font-bold uppercase text-primary tracking-wider">President</p>
                  <p className="text-sm font-semibold">{certificateSignatories.president.printedName}</p>
                  <p className="text-xs text-muted-foreground">{certificateSignatories.president.designation}</p>
                </div>
              </div>

              {conflict&&<p role="alert" className="text-sm font-medium text-destructive">{conflict}</p>}
              {/* Dispatch Options */}
              <div className="flex items-center space-x-2 pt-2">
                <Checkbox
                  id="auto-email-toggle"
                  checked={form.auto_email}
                  onCheckedChange={(checked) =>
                    setForm((prev) => ({ ...prev, auto_email: Boolean(checked) }))
                  }
                />
                <Label htmlFor="auto-email-toggle" className="text-xs font-medium cursor-pointer">
                  Automatically dispatch certificate to recipient's email address upon creation
                </Label>
              </div>

              <div className="flex justify-end pt-3">
                <Button
                  className="gap-2 bg-gradient-to-r from-emerald-600 via-teal-700 to-green-700 hover:opacity-95 text-white font-medium shadow-sm"
                  onClick={() => issueOneMutation.mutate()}
                  disabled={issueOneMutation.isPending || !form.recipient_name.trim() || !selectedEvent || !!conflict || (!!rank&&(isError||isLoading))}
                >
                  <Award className="h-4 w-4" />
                  {issueOneMutation.isPending ? "Generating Certificate…" : "Issue & Save Certificate"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================= TAB 3: BATCH & CSV WIZARD ================= */}
        <TabsContent value="batch">
          <BatchIssueWizard
            createdBy={createdBy}
            initialEventId={eventId}
            onFinished={() => setActiveTab("directory")}
          />
        </TabsContent>

        {/* ================= TAB 4: SYSTEM AUDIT & DELIVERY LOGS ================= */}
        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold">Official System Audit Trail</CardTitle>
              <CardDescription>
                Chronological ledger of all certificate issuances, reissues, revocations, and status alterations.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!allAuditLogs?.length ? (
                <div className="py-12 text-center text-xs text-muted-foreground border rounded-lg border-dashed">
                  No system audit records logged yet.
                </div>
              ) : (
                <div className="overflow-x-auto border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Admin ID</TableHead>
                        <TableHead>Certificate ID</TableHead>
                        <TableHead>Reason / Summary</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allAuditLogs.map((log) => (
                        <TableRow key={log.id} className="text-xs">
                          <TableCell className="font-mono text-muted-foreground">
                            {new Date(log.createdAt).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="uppercase font-bold text-[10px]">
                              {log.action}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-muted-foreground">
                            {log.adminId ? `${log.adminId.slice(0, 8)}…` : "System"}
                          </TableCell>
                          <TableCell className="font-mono font-semibold">
                            {log.certificateId ? `${log.certificateId.slice(0, 8)}…` : "—"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {log.reason || "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ================= MODALS & DIALOGS ================= */}

      {/* 1. Live Certificate Preview Dialog */}
      <CertificatePreviewDialog
        certificate={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />

      {/* 2. Reissue Certificate Dialog */}
      <ReissueCertificateDialog
        certificate={reissueTarget}
        adminId={createdBy}
        onClose={() => setReissueTarget(null)}
        onSuccess={(newCert) => setPreviewTarget(newCert)}
      />

      {/* 3. Certificate Audit Dialog */}
      <CertificateAuditDialog
        certificate={auditTarget}
        onClose={() => setAuditTarget(null)}
      />

      {/* 4. QR Code Preview Dialog */}
      <Dialog open={Boolean(qrTarget)} onOpenChange={(open) => !open && setQrTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Certificate Verification QR</DialogTitle>
            <DialogDescription>
              Scan with mobile phone to verify authenticity against official records.
            </DialogDescription>
          </DialogHeader>
          {qrTarget && (
            <div className="space-y-4 text-center">
              <CertificateQrPreview
                value={buildVerificationUrl(qrTarget.verificationToken)}
                className="mx-auto h-52 w-52"
              />
              <div className="space-y-1">
                <p className="font-mono text-xs font-bold">{qrTarget.certificateNumber}</p>
                <p className="text-xs text-muted-foreground">{qrTarget.recipientName}</p>
              </div>
              <div className="flex justify-center gap-2">
                <Button
                  size="sm"
                  className="gap-1.5"
                  onClick={() =>
                    void downloadQrSvg(
                      buildVerificationUrl(qrTarget.verificationToken),
                      `qr-${qrTarget.certificateNumber}`
                    )
                  }
                >
                  <Download className="h-4 w-4" />
                  Download SVG
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await navigator.clipboard.writeText(buildVerificationUrl(qrTarget.verificationToken));
                    toast.success("Verification link copied!");
                  }}
                >
                  Copy Link
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 5. Revoke Reason Dialog */}
      <Dialog open={Boolean(revokeTarget)} onOpenChange={(open) => !open && setRevokeTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <ShieldOff className="h-5 w-5" />
              Revoke Certificate
            </DialogTitle>
            <DialogDescription>
              Revoking marks certificate <strong>{revokeTarget?.certificateNumber}</strong> as
              invalid. The record remains for public scanner verification indicating it was revoked.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="revoke-reason-input">Reason for Revocation *</Label>
            <Input
              id="revoke-reason-input"
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              placeholder="e.g. Issued by mistake / Plagiarism / Disciplinary"
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRevokeTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!revokeReason.trim() || revokeMutation.isPending}
              onClick={() => revokeMutation.mutate()}
            >
              Confirm Revocation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 6. Delete Confirmation Dialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this certificate permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.certificateNumber} for {deleteTarget?.recipientName} will be removed
              from the database. Scanners will see "Certificate Not Found". If you want to keep
              a record of invalidation, use <strong>Revoke</strong> instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteTarget && removeCertificate.mutate(deleteTarget.id)}
            >
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
