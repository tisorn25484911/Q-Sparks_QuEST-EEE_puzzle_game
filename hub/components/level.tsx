import { LEVELS } from '@/lib/stories';
/** How hard a story is, in five small bars that rise. */
export const Level = ({ of }: { of: number }) => <p className="level">Difficulty<span role="img" aria-label={`${of} of ${LEVELS}`}>{Array.from({ length: LEVELS }, (_, i) => <i key={i} data-on={i < of} />)}</span></p>;
