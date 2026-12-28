import { Skeleton } from "./ui/skeleton";

// Squelette de la liste : mêmes lignes que le contenu final, sans fausse
// progression (il n'y a pas d'étapes réelles à afficher).
const ArticleListSkeleton = ({ rows = 8 }) => (
  <div aria-busy="true" aria-label="Chargement des articles" data-testid="list-skeleton">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="py-4 border-b border-muted">
        <Skeleton className={`h-5 motion-reduce:animate-none ${i % 3 === 0 ? 'w-4/5' : i % 3 === 1 ? 'w-2/3' : 'w-3/4'}`} />
        <Skeleton className="h-3.5 w-1/3 mt-2 motion-reduce:animate-none" />
      </div>
    ))}
  </div>
);

export default ArticleListSkeleton;
