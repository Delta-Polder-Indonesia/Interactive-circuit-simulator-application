// Tampilan PC: palet vertikal di sisi kiri, judul "Komponen" bisa diklik untuk mencari.
import { useState } from "react";
import { COMPONENT_CATEGORIES } from "../../../components-catalog";
import { cn } from "../../../utils";
import { PanelToggle } from "../../toolbar/PanelIcon";
import { PaletteButton, filterCategories, useFocusOnOpen } from "../shared";

export function DesktopPalette({ onCollapse }: { onCollapse?: () => void }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useFocusOnOpen(searchOpen);
  const groups = searchOpen && query.trim() ? filterCategories(query) : COMPONENT_CATEGORIES;

  function closeSearch() {
    setSearchOpen(false);
    setQuery("");
  }

  return (
    <section aria-label="Palet komponen" className="md:flex md:min-h-0 md:flex-1 md:flex-col">
      <div className="hidden items-center border-b border-zinc-200 md:flex">
      <h2 className="min-w-0 flex-1">
        <button
          type="button"
          aria-expanded={searchOpen}
          aria-controls="component-search"
          onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
          title="Klik untuk mencari komponen"
          className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold text-zinc-500 hover:text-zinc-800"
        >
          Komponen
          <span aria-hidden className="text-[10px] font-normal text-zinc-400">{searchOpen ? "tutup" : "cari"}</span>
        </button>
      </h2>
      {onCollapse && <div className="pr-2"><PanelToggle side="left" label="Sembunyikan panel komponen" onClick={onCollapse} /></div>}
      </div>
      {searchOpen && (
        <div id="component-search" className="border-b border-zinc-200 p-2">
          <input
            ref={searchRef}
            type="search"
            aria-label="Cari komponen"
            placeholder="Cari komponen, mis. LM317, transistor, kapasitor"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && closeSearch()}
            className="w-full border border-zinc-300 px-2 py-1 text-xs outline-none focus:border-orange-700"
          />
          {query.trim() && groups.length === 0 && (
            <p className="px-1 pt-2 text-[11px] text-zinc-500">Tidak ada komponen yang cocok.</p>
          )}
        </div>
      )}
      <div className="flex gap-3 overflow-x-auto p-2 md:min-h-0 md:flex-1 md:block md:overflow-x-hidden md:overflow-y-auto">
        {groups.map((category) => (
          <section key={category.name} className="shrink-0 md:shrink" aria-label={category.name}>
            <h3 className="px-1 pb-1 text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
              {category.name}
            </h3>
            <div className="flex gap-1 md:mb-2 md:grid md:grid-cols-2">
              {category.types.map((type) => (
                <PaletteButton
                  key={type}
                  type={type}
                  className={cn(
                    "flex w-20 shrink-0 cursor-grab flex-col items-center border bg-white py-1 text-[11px] text-zinc-700 md:w-auto",
                    "border-zinc-200 hover:border-zinc-400 data-[active]:border-orange-700 data-[active]:bg-orange-50",
                  )}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
