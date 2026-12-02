import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { buildMeta } from "@/lib/seo";
import { FALLBACK_PROJECTS } from "@/lib/portfolio-fallbacks";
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
    const realProjects = FALLBACK_PROJECTS.slice(0, 4);
    const realSlugs = new Set(realProjects.map((p) => p.slug));
    const remaining = dbProjects.filter((p) => !realSlugs.has(p.slug));
    return [...realProjects, ...remaining].slice(0, 6);
  } catch {
    return FALLBACK_PROJECTS;
  }
}

async function getTestimonials() {
  try {
    return await prisma.testimonial.findMany({
      where: { isPublished: true },
      orderBy: { order: "asc" },
      take: 12,
    });
  } catch {
    return [];
  }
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
