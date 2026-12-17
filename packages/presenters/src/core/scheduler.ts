/**
 * Planificateur injecté : exécute une tâche plus tard et renvoie de quoi l'annuler.
 * Le délai appartient à la racine de composition ; aucun view-model n'appelle `setTimeout`.
 */
export interface Scheduler {
  schedule(task: () => void): () => void;
}
