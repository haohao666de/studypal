// Deprecated — not referenced by App; cleanup tracked in a follow-up change.
import { projects } from '../data/projects'
import ProjectCard from './ProjectCard'

function ProjectsSection() {
  return (
    <section
      id="projects"
      className="bg-slate-50 py-20 dark:bg-slate-950 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-6 sm:px-8">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
          项目
        </h2>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          一些我做过、还在做、想做的事
        </p>
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </div>
    </section>
  )
}

export default ProjectsSection
