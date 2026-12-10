import { useEffect, useState } from "react";

/** URL of a file in public/data, relative to wherever the site is hosted. */
export const dataUrl = (file) => `${import.meta.env.BASE_URL}data/${file}`;

const cache = new Map();

function load(file) {
  if (!cache.has(file)) {
    cache.set(
      file,
      fetch(dataUrl(file)).then((r) => {
        if (!r.ok) throw new Error(`${file}: ${r.status} ${r.statusText}`);
        return r.json();
      }),
    );
  }
  return cache.get(file);
}

/** Fetch a JSON file from public/data once; returns { data, error }. */
export function useData(file) {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    let live = true;
    load(file).then(
      (data) => live && setState({ data, error: null }),
      (error) => live && setState({ data: null, error }),
    );
    return () => {
      live = false;
    };
  }, [file]);
  return state;
}
