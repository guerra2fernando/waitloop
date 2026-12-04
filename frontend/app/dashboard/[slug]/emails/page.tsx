import { EmailsView } from "@/components/dashboard/emails-view";

export const dynamic = "force-dynamic";

export default async function EmailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <EmailsView slug={slug} />;
}
