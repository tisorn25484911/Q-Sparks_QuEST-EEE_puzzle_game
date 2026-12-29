import type { Metadata } from 'next';
import { Top } from '@/components/bar';
import { LICENCES } from '@/lib/stories';
export const metadata: Metadata = { title: 'Credits' };
const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/', OFL = 'https://openfontlicense.org', MIT = 'https://opensource.org/license/mit';
/** Whatever was borrowed, who made it, and under which licence it came. */
const LIST: [string, string, string?, string?][] = [
  ['The stories, the rooms and the papers', 'QuEST@EEE'],
  ['The Earth and the Moon', 'Solar System Scope, after NASA, cropped and recoloured', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  ['The holograms', 'Adapted from “Infinite, 3D Head Scan” by Lee Perry-Smith, based on a work at triplegangers.com', 'CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'],
  ['Furniture, plants and surfaces', 'Poly Haven and The Base Mesh', 'CC0', CC0],
  ['The people and the hands', 'MakeHuman', 'CC0', CC0],
  ['The music of the films', 'Chopin, played by Jeannette Fang for Musopen. “Lifewave 2k” by The Cynic Project. “Observing the Star” by yd', 'CC0', CC0],
  ['The small sounds', 'Joseph Sardin, Axeline T., Denis Chardonnet and GlaneurDeSons, BigSoundBank', 'CC0', CC0],
  ['The drawing in three dimensions', 'three.js, meshoptimizer by Arseny Kapoulkine, and simplex noise by Ashima Arts and Stefan Gustavson', 'MIT', MIT],
  ['The letters', 'Cardo, Commissioner, Literata, Tektur, Caveat, GFS Neohellenic and Jost', 'SIL OFL 1.1', OFL]
];
export default function Credits() {
  return (
    <>
      <Top home="/" links={[]} />
      <main id="main" className="page"><h1>Credits</h1>
        <dl className="credits">{LIST.map(([what, who, licence, to]) => <div key={what}><dt>{what}</dt><dd>{who}{licence && <a href={to} target="_blank" rel="noopener noreferrer license">{licence}</a>}</dd></div>)}</dl>
        <p className="links"><a href={LICENCES} target="_blank">The licences of the code and the letters in full</a></p>
      </main>
    </>
  );
}
