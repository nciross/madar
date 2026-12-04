import { Loader } from "../brand/Loader";

/** Holds the place of what is loading, with Madar's own loading animation. */
export function Skeleton({ label }: { label: string }) {
  return <Loader label={label} />;
}
