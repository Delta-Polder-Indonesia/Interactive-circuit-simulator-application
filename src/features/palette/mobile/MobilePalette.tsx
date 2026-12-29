// Tampilan HP: palet mendatar yang bisa digeser, kotak pencarian selalu terlihat di atas.
// Semua gaya khusus HP ada di file ini, jadi bisa diubah tanpa menyentuh tampilan PC.
import { useState } from "react";
import { COMPONENT_CATEGORIES } from "../../../components-catalog";
import { PaletteButton, filterCategories } from "../shared";


export function MobilePalette() {
  const [query, setQuery] = useState("");
  const groups = query.trim() ? filterCategories(query) : COMPONENT_CATEGORIES;

  return (
    <section aria-label="Palet komponen" className="flex flex-col">
      <div className="border-b border-zinc-200 p-2">
        <input
          type="search"
          aria-label="Cari komponen"
          placeholder="Cari komponen"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full border border-zinc-300 px-2 py-1 text-xs outline-none focus:border-orange-700"
        />
      </div>
      {query.trim() && groups.length === 0 && (
        <p className="px-3 py-2 text-[11px] text-zinc-500">Tidak ada komponen yang cocok.</p>
      )}
      <div className="flex gap-3 overflow-x-auto p-2">
        {groups.map((category) => (
          <section key={category.name} className="shrink-0" aria-label={category.name}>
            <h3 className="px-1 pb-1 text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
              {category.name}
            </h3>
            <div className="flex gap-1">
              {category.types.map((type) => (
                <PaletteButton
                  key={type}
                  type={type}
                  className="flex w-20 shrink-0 cursor-grab flex-col items-center border border-zinc-200 bg-white py-1 text-[11px] text-zinc-700 hover:border-zinc-400 data-[active]:border-orange-700 data-[active]:bg-orange-50"
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
