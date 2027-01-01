import type { ProjectsViewModel } from '@asit/presenters';
import { useState } from 'react';
import { useViewModel } from '../bindings/use-view-model';
import { messages } from '../i18n/messages.fr';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

export function ProjectsScreen({ projects }: { projects: ProjectsViewModel }) {
  const state = useViewModel(projects);
  const [name, setName] = useState('');
  const [author, setAuthor] = useState('');
  const unreadable = new Set(state.unreadable);
  const tooRecent = new Set(state.tooRecent);
  const text = messages.projects;

  return (
    <div className="projects">
      <header className="projects__header">
        <h2>{messages.screens.projects}</h2>
        <button className="projects__sample" onClick={() => void projects.createSample()}>
          {text.loadSample}
        </button>
      </header>
      {state.errorCode && (
        <p className="projects__error" role="alert">
          {text.errors[state.errorCode]}
        </p>
      )}
      <form
        className="projects__form"
        aria-labelledby="projects-new"
        onSubmit={(event) => {
          event.preventDefault();
          void projects.create({ name, author });
        }}
      >
        <h3 id="projects-new">{text.newProject}</h3>
        <label>
          {text.name}
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          {text.author}
          <input value={author} onChange={(event) => setAuthor(event.target.value)} />
        </label>
        <button type="submit">{text.submit}</button>
      </form>
      <section className="projects__list" aria-labelledby="projects-list">
        <h3 id="projects-list">{text.list}</h3>
        {state.projects.length > 0 ? (
          <ul>
            {state.projects.map((project) => {
              const outdated = tooRecent.has(project.id);
              const broken = unreadable.has(project.id);
              return (
                <li key={project.id}>
                  <div>
                    <strong>{project.name}</strong>
                    <small>
                      {text.updatedAt}{' '}
                      <time dateTime={project.updatedAt}>
                        {dateFormat.format(new Date(project.updatedAt))}
                      </time>
                      {broken && <span className="projects__badge">{text.unreadable}</span>}
                      {outdated && <span className="projects__badge">{text.tooRecent}</span>}
                    </small>
                  </div>
                  <button
                    className="projects__open"
                    disabled={broken || outdated}
                    aria-label={`${text.open} « ${project.name} »`}
                    onClick={() => void projects.open(project.id)}
                  >
                    {text.open}
                  </button>
                  <button
                    aria-label={`${text.remove} « ${project.name} »`}
                    onClick={() => {
                      if (window.confirm(text.confirmRemove(project.name)))
                        void projects.remove(project.id);
                    }}
                  >
                    {text.remove}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>{state.status === 'loading' ? text.loading : text.empty}</p>
        )}
      </section>
    </div>
  );
}
