import "server-only";
import { getF1Notes, noteFor, type F1NoteRow } from "./f1-notes";
import { normName } from "./live/http";
import { cachedF1Grid } from "./live/f1-drivers";
import { cachedWikiPhotos } from "./live/wiki-photos";
import { load } from "./load";

/** A small driver photo for lists (standings, podiums): the editors' upload, else the free Wikimedia one. */
export type DriverFace = { src: string; credit: string };
/** Keyed by normName(driver name), so names from any F1 table find their face. */
export type DriverFaces = Record<string, DriverFace>;

export async function getDriverFaces(): Promise<DriverFaces> {
  const [grid, notes] = await Promise.all([load("f1:grid", cachedF1Grid, null), load("f1:notes", getF1Notes, new Map<string, F1NoteRow>())]);
  if (!grid) return {};
  const wiki = await load("f1:wiki-photos", () => cachedWikiPhotos(grid.drivers.map((d) => d.wikipedia ?? "")), {});
  const out: DriverFaces = {};
  for (const d of grid.drivers) {
    const own = noteFor(notes.get(d.id), "en")?.photo;
    const photo = own ?? wiki[d.wikipedia ?? ""];
    if (photo) out[normName(d.name)] = { src: photo.src, credit: photo.credit };
  }
  return out;
}

export const faceOf = (faces: DriverFaces | undefined, name: string | null | undefined) => (faces && name ? faces[normName(name)] : undefined);
