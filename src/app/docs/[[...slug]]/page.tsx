import type { Metadata } from "next";
import { notFound } from "next/navigation";
import defaultMdxComponents from "fumadocs-ui/mdx";
import { DocsPage, DocsBody, DocsTitle, DocsDescription } from "fumadocs-ui/page";
import { source } from "@/lib/source";

interface DocsPageProps
{
  params:
  {
    slug?: string[];
  };
}

export default async function Page({ params }: DocsPageProps)
{
  const page = source.getPage(params.slug);
  if (!page)
  {
    notFound();
  }

  const MDX = page.data.body;

  return (
    <DocsPage
      toc={page.data.toc}
      tableOfContent={{
        style: "clerk",
      }}
    >
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDX components={defaultMdxComponents} />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams()
{
  return source.generateParams();
}

export function generateMetadata({ params }: DocsPageProps): Metadata
{
  const page = source.getPage(params.slug);
  if (!page)
  {
    notFound();
  }

  return (
  {
    title: `${page.data.title} | CSC MUJ Docs`,
    description: page.data.description,
    alternates: {
      canonical: `/${["docs", ...(params.slug ?? [])].join("/")}`,
    },
  });
}
