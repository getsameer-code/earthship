import { notFound } from "next/navigation";
import Modal from "@/components/Modal";
import ProjectDetail from "@/components/ProjectDetail";
import { getPublishedProject } from "@/lib/project";

// Shown when a project is opened from within the site. Direct visits get app/projects/[id]/page.tsx.
export default async function Page({ params }: PageProps<"/projects/[id]">) {
  const project = await getPublishedProject((await params).id);
  if (!project) notFound();
  return (
    <Modal labelledBy="project-title">
      <ProjectDetail project={project} titleId="project-title" />
    </Modal>
  );
}
