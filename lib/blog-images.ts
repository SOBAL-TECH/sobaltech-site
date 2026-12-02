const BLOG_COVERS = [
  "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1400&h=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?w=1400&h=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=1400&h=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1400&h=800&auto=format&fit=crop&q=80",
] as const;

export function getBlogCover(slug: string, index = 0): string {
  const hash = [...slug].reduce((total, character) => total + character.charCodeAt(0), 0);
  return BLOG_COVERS[(hash + index) % BLOG_COVERS.length];
}

export function ensureBlogCover<T extends { slug?: string | null; coverImage?: string | null }>(
  post: T,
  index = 0,
): T & { coverImage: string } {
  return {
    ...post,
    coverImage: post.coverImage ?? getBlogCover(post.slug ?? "", index),
  };
}
