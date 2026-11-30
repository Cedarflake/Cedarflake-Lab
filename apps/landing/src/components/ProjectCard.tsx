import { useEffect, useRef, useState, type CSSProperties } from "react"
import { ArrowUpRight } from "lucide-react"

import { siteConfig } from "../config/site"
import { projectPrimaryUrl, projectSourceLabel } from "../lib/projectCatalog"
import type { ShowcaseProject } from "../types/project"
import { ProjectActions } from "./ProjectActions"

interface ProjectCardProps {
  project: ShowcaseProject
}

type CoverLoadState = "loading" | "ready" | "error"

interface ProjectCardStyle extends CSSProperties {
  "--color-accent": string
}

const projectDateFormatter = new Intl.DateTimeFormat(siteConfig.locale, {
  day: "2-digit",
  month: "short",
  timeZone: siteConfig.timeZone,
  year: "numeric",
})

export function ProjectCard({ project }: ProjectCardProps) {
  const [coverLoadState, setCoverLoadState] = useState<CoverLoadState>("loading")
  const coverImageRef = useRef<HTMLImageElement>(null)
  const { accentColor, cover, label, note, tags } = project.showcase
  const cardStyle: ProjectCardStyle = { "--color-accent": accentColor }

  useEffect(() => {
    const image = coverImageRef.current

    if (!image) {
      return
    }

    if (!image.complete) {
      setCoverLoadState("loading")
      return
    }

    setCoverLoadState(image.naturalWidth > 0 ? "ready" : "error")
  }, [cover.src])

  return (
    <article className="project-card" style={cardStyle}>
      <a
        className="project-primary-link"
        data-project-primary-link="true"
        href={projectPrimaryUrl(project)}
        rel="noreferrer"
        target="_blank"
        aria-label={`View ${project.title} source on GitHub (opens in a new tab)`}
      />
      <div className="project-card__surface">
        <div className="project-card__cover" data-load-state={coverLoadState}>
          <img
            ref={coverImageRef}
            src={cover.src}
            alt={cover.alt}
            width={cover.width}
            height={cover.height}
            loading="lazy"
            decoding="async"
            draggable={false}
            onLoad={() => setCoverLoadState("ready")}
            onError={() => setCoverLoadState("error")}
          />
        </div>
        <div className="project-card__body">
          <div className="project-card__meta">
            <span>{label}</span>
            <time dateTime={project.updatedAt}>
              Updated {projectDateFormatter.format(new Date(project.updatedAt))}
            </time>
          </div>
          <div className="project-card__title-row">
            <h3>{project.title}</h3>
            <ArrowUpRight aria-hidden="true" />
          </div>
          <p className="project-card__summary">{project.summary}</p>
          <footer className="project-card__footer">
            <ProjectActions project={project} />
            <ul className="tag-list" aria-label={`${project.title} technologies`}>
              {tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <code className="source-path">{projectSourceLabel(project)}</code>
            {note ? <span className="project-card__note">{note}</span> : null}
          </footer>
        </div>
      </div>
    </article>
  )
}
