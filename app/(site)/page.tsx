import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { buildMeta } from "@/lib/seo";
import { ensureProjectVisuals, FALLBACK_PROJECTS } from "@/lib/portfolio-fallbacks";
import { HeroSection } from "@/components/site/hero-section";
import { LiveDashboardSection } from "@/components/site/live-dashboard-section";
import { ServicesPreview } from "@/components/site/services-preview";
import { FeaturedProjects } from "@/components/site/featured-projects";
import { TestimonialsSection } from "@/components/site/testimonials-section";
import { TechStackSection } from "@/components/site/tech-stack-section";
import { CTASection } from "@/components/site/cta-section";

// ─── SEO ──────────────────────────────────────────────────────────────────────

export const metadata: Metadata = buildMeta({
  title: "Sobaltech | Software, IT and AI Solutions",
  description:
    "Sobaltech provides software development, IT services, cybersecurity, cloud, networking, data, and AI solutions for growing businesses.",
  path: "/",
});

// ─── Data fetching ────────────────────────────────────────────────────────────

async function getFeaturedProjects() {
  try {
    const dbProjects = await prisma.project.findMany({
      where: { isPublished: true },
      orderBy: [{ isFeatured: "desc" }, { order: "asc" }],
    });
    if (dbProjects.length === 0) return FALLBACK_PROJECTS.slice(0, 6);
    const databaseSlugs = new Set(dbProjects.map((project) => project.slug));
    const orderedProjects = dbProjects.map((project, index) =>
      ensureProjectVisuals(project, index)
    );
    const missingFallbackProjects = FALLBACK_PROJECTS.filter(
      (project) => !databaseSlugs.has(project.slug)
    );
    return [...orderedProjects, ...missingFallbackProjects].slice(0, 6);
  } catch {
    return FALLBACK_PROJECTS;
  }
}

async function getTestimonials() {
  return [];
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const [projects, testimonials] = await Promise.all([
    getFeaturedProjects(),
    getTestimonials(),
  ]);

  return (
    <>
      <HeroSection />
      <TechStackSection />
      <LiveDashboardSection />
      <ServicesPreview />
      <FeaturedProjects projects={projects} />
      <TestimonialsSection testimonials={testimonials} />
      <CTASection />
    </>
  );
}
