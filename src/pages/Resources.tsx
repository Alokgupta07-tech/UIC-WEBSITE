import { Layout } from "@/components/layout/Layout";
import { Seo } from "@/components/seo/Seo";
import { Reveal } from "@/components/shared/Reveal";
import {
  ExternalLink,
  Briefcase,
  FileText,
  BookOpen,
  Presentation,
} from "lucide-react";
import { Helmet } from "react-helmet-async";

import { club, artwork } from "@/content";
import Art from "@/components/Art";
const resources = club.resources;
const Resources = () => {
  return (
    <Layout>
      <Helmet>
        <title>Resources — Unstop Igniters Club</title>
        <meta
          name="description"
          content="Helpful resources for students and job seekers"
        />
      </Helmet>
      <Seo
        title="Resources"
        description="Helpful resources for students and job seekers"
        path="/resources"
      />

      {/* Header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 py-16">
        <div className="container mx-auto px-4">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <h1 className="mb-4 text-4xl font-bold md:text-5xl">
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  Resource Library
                </span>
              </h1>
              <p className="text-lg text-muted-foreground">
                Everything you need to accelerate your career journey, curated
                by Unstop.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Grid */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="grid gap-6 md:grid-cols-2">
            {resources.map((resource, index) => (
              <Reveal key={resource.title} delay={index * 0.1}>
                <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-lg">
                  <Art
                    className="mb-5 aspect-[3/1] w-full rounded-xl object-cover"
                    src={resource.image}
                    fallback={artwork("resource", resource.id)}
                    alt=""
                  />
                  <div>
                    <h3 className="text-xl font-bold">{resource.title}</h3>
                  </div>

                  <p className="mb-8 flex-1 text-muted-foreground">
                    {resource.description}
                  </p>

                  <a
                    href={resource.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-fit items-center gap-2 rounded-lg bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    Explore Resource
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Resources;
