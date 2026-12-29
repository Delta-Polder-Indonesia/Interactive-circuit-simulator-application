import { useState } from "react";
import { CATALOG, pinKey } from "../../components-catalog";
import { SWITCH_VARIANT_TYPES } from "../../components-catalog/variants-switch";
import { circuitActions, useCircuitStore, useSimulationState } from "../../state";
import type { CircuitComponent, ComponentPropsMap, ComponentType } from "../../types";
import { formatSI, parseSI } from "../../utils";
import { PanelToggle } from "../toolbar/PanelIcon";

interface FieldProps {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  scale: "linear" | "log";
  unitFactor?: number;
  onChange: (value: number) => void;
}

const SLIDER_STEPS = 1000;

function NumberField({ label, unit, value, min, max, scale, unitFactor = 1, onChange }: FieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  // Tampilan dalam satuan `unit` (mis. µF); nilai internal tetap satuan dasar.
  const shown =
    unitFactor === 1 ? formatSI(value, "").trim() : String(Number((value / unitFactor).toPrecision(6)));
  const invalid = draft !== null && !isValid(parseSI(draft));

  function isValid(n: number | null): n is number {
    // Nilai pada skala log harus positif; nilai ketikan boleh di luar rentang slider.
    return n !== null && Number.isFinite(n) && (scale === "linear" ? Math.abs(n) <= 1e6 : n >= 1e-12 && n <= 1e12);
  }

  const position =
    scale === "log" ? Math.log(value / min) / Math.log(max / min) : (value - min) / (max - min);

  const fromSlider = (p: number) => {
    const t = p / SLIDER_STEPS;
    const raw = scale === "log" ? min * Math.pow(max / min, t) : min + (max - min) * t;
    onChange(scale === "log" ? Number(raw.toPrecision(2)) : Math.round(raw * 10) / 10);
  };

  return (
    <div className="space-y-1">
      <label className="block text-xs text-zinc-600">{label}</label>
      <div className="flex border border-zinc-300 focus-within:border-orange-700">
        <input
          type="text"
          inputMode="text"
          aria-label={label}
          aria-invalid={invalid}
          className="min-w-0 flex-1 px-2 py-1 font-mono text-sm outline-none"
          value={draft ?? shown}
          onFocus={() => setDraft(shown)}
          onBlur={() => setDraft(null)}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          onChange={(e) => {
            setDraft(e.target.value);
            // Angka polos dibaca dalam satuan tampilan (µF); teks berawalan/berakhiran satuan dibaca SI penuh (mis. 4.7u, 4.7uF).
            const parsed = parseSI(e.target.value);
            const hasLetter = /[a-zA-Zµ]/.test(e.target.value);
            const stored = parsed === null ? null : hasLetter || unitFactor === 1 ? parsed : parsed * unitFactor;
            if (isValid(stored)) onChange(stored);
          }}
        />
        <span className="border-l border-zinc-300 bg-zinc-50 px-2 py-1 text-sm text-zinc-500">{unit}</span>
      </div>
      {invalid && <p className="text-[11px] text-orange-700">Nilai tidak valid. Contoh: 4.7k, 100u</p>}
      <input
        type="range"
        aria-label={`Slider ${label}`}
        className="w-full accent-orange-700"
        min={0}
        max={SLIDER_STEPS}
        value={Math.round(Math.max(0, Math.min(1, position)) * SLIDER_STEPS)}
        onChange={(e) => fromSlider(Number(e.target.value))}
      />
    </div>
  );
}

function Reading({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2 border-b border-zinc-200 py-1 text-xs last:border-b-0">
      <span className="text-zinc-500">{label}</span>
      <span className="font-mono text-zinc-900">{value}</span>
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs text-zinc-600" htmlFor={`select-${label}`}>
        {label}
      </label>
      <select
        id={`select-${label}`}
        className="w-full border border-zinc-300 bg-white px-2 py-1 text-sm outline-none focus:border-orange-700"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function ComponentFields<K extends ComponentType>({ type, id, props }: { type: K; id: string; props: ComponentPropsMap[K] }) {
  return (
    <>
      {CATALOG[type].fields.map((field) =>
        field.kind === "select" ? (
          <SelectField
            key={`${id}-${field.key}`}
            label={field.label}
            value={props[field.key] as string}
            options={field.options ?? []}
            onChange={(v) => circuitActions.updateProps<K>(id, { [field.key]: v } as Partial<ComponentPropsMap[K]>)}
          />
        ) : (
          <NumberField
            key={`${id}-${field.key}`}
            label={field.label}
            unit={field.unit}
            min={field.min}
            max={field.max}
            scale={field.scale}
            unitFactor={field.unitFactor}
            value={props[field.key] as number}
            onChange={(v) => circuitActions.updateProps<K>(id, { [field.key]: v } as Partial<ComponentPropsMap[K]>)}
          />
        ),
      )}
    </>
  );
}

function ComponentPanel({ component }: { component: CircuitComponent }) {
  const { readings, warnings } = useSimulationState();
  const reading = readings[component.id];
  const isSource = [
    "voltageSource",
    "acVoltageSource",
    "battery",
    "solarCell",
    "opamp",
    "andGate",
    "orGate",
    "nandGate",
    "norGate",
    "xorGate",
    "notGate",
    "bufferGate",
  ].includes(component.type);
  const sign = isSource ? -1 : 1;
  const isSwitch = component.type === "switch" || SWITCH_VARIANT_TYPES.has(component.type);
  const switchClosed = isSwitch ? (component.props as { closed: boolean }).closed : false;

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-zinc-900">
          {CATALOG[component.type].name} {component.label}
        </h3>
        <p className="text-xs text-zinc-500">{CATALOG[component.type].description}</p>
      </div>

      {reading && (
        <div className="border border-zinc-200 px-2">
          <Reading label="Tegangan" value={formatSI(reading.voltage, "V")} />
          <Reading label={isSource ? "Arus keluar (+)" : "Arus"} value={formatSI(sign * reading.current, "A")} />
          <Reading label={isSource ? "Daya disuplai" : "Daya diserap"} value={formatSI(sign * reading.power, "W")} />
          {component.type === "led" && (
            <Reading
              label="Kondisi"
              value={reading.overCurrent ? "Berbahaya" : reading.current > 1e-4 ? "Menyala" : "Padam"}
            />
          )}
          {component.type === "fuse" && (
            <Reading label="Kondisi" value={reading.blown ? "Putus" : "Utuh"} />
          )}
          {reading.overVoltage && <Reading label="Kondisi" value="Tegangan berlebih!" />}
        </div>
      )}

      {warnings
        .filter((w) => w.componentId === component.id)
        .map((w) => (
          <p key={w.message} className="border border-orange-700 bg-orange-50 p-2 text-xs text-orange-800">
            Peringatan. {w.message}
          </p>
        ))}

      {isSwitch && (
        <button
          type="button"
          aria-pressed={switchClosed}
          onClick={() => circuitActions.toggleSwitch(component.id)}
          className={`w-full border py-2 text-xs font-medium ${
            switchClosed
              ? "border-orange-700 bg-orange-700 text-white"
              : "border-zinc-300 bg-white text-zinc-800"
          }`}
        >
          {switchClosed ? "ON (tertutup) - klik untuk membuka" : "OFF (terbuka) - klik untuk menutup"}
        </button>
      )}

      <ComponentFields type={component.type} id={component.id} props={component.props} />

      <div className="flex gap-2">
        <button type="button" onClick={circuitActions.rotate} className="flex-1 border border-zinc-300 py-1 text-xs hover:bg-zinc-100">
          Putar 90° ({component.rotation}°)
        </button>
        <button type="button" onClick={circuitActions.deleteSelected} className="flex-1 border border-zinc-300 py-1 text-xs hover:bg-zinc-100">
          Hapus
        </button>
      </div>
    </div>
  );
}

export function PropertyInspector({ onCollapse }: { onCollapse?: () => void }) {
  const selection = useCircuitStore((s) => s.selection);
  const components = useCircuitStore((s) => s.components);
  const wires = useCircuitStore((s) => s.wires);
  const { pinVoltages, wireCurrents, warnings } = useSimulationState();

  const component =
    selection?.kind === "component" ? components.find((c) => c.id === selection.id) : undefined;
  const wire = selection?.kind === "wire" ? wires.find((w) => w.id === selection.id) : undefined;

  let body;
  if (component) {
    body = <ComponentPanel component={component} />;
  } else if (wire) {
    body = (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Kabel</h3>
        <div className="border border-zinc-200 px-2">
          <Reading label="Tegangan node" value={formatSI(pinVoltages[pinKey(wire.from)] ?? 0, "V")} />
          <Reading label="Arus" value={formatSI(Math.abs(wireCurrents[wire.id] ?? 0), "A")} />
        </div>
        <button type="button" onClick={circuitActions.deleteSelected} className="w-full border border-zinc-300 py-1 text-xs hover:bg-zinc-100">
          Hapus kabel
        </button>
      </div>
    );
  } else if (selection?.kind === "node") {
    const owner = components.find((c) => c.id === selection.pin.componentId);
    body = (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Node pada pin {owner?.label}</h3>
        <div className="border border-zinc-200 px-2">
          <Reading label="Tegangan ke Ground" value={formatSI(pinVoltages[pinKey(selection.pin)] ?? 0, "V")} />
        </div>
        <p className="text-xs text-zinc-500">Tarik dari pin ini ke pin lain untuk membuat kabel.</p>
      </div>
    );
  } else {
    body = (
      <div className="space-y-3 text-xs text-zinc-600">
        <p>Pilih komponen, kabel, atau pin untuk melihat tegangan, arus, dan daya.</p>
        <ol className="list-decimal space-y-1 pl-4">
          <li>Klik komponen di palet lalu klik kanvas, atau seret ke kanvas.</li>
          <li>Tarik dari pin ke pin untuk membuat kabel.</li>
          <li>Pasang Ground sebagai referensi 0 V.</li>
          <li>Ubah nilai saat simulasi berjalan dan amati hasilnya.</li>
        </ol>
        {warnings.map((w) => (
          <p key={w.message} className="border border-orange-700 bg-orange-50 p-2 text-orange-800">
            Peringatan. {w.message}
          </p>
        ))}
        <div className="space-y-1 border-t border-zinc-200 pt-2">
          <p className="font-semibold text-zinc-500">Warna tegangan</p>
          {[
            ["#2563eb", "Negatif"],
            ["#8b929c", "0 V / Ground"],
            ["#16a34a", "Positif"],
            ["#ca8a04", "Positif tinggi"],
          ].map(([color, label]) => (
            <p key={label} className="flex items-center gap-2">
              <span className="h-[3px] w-6" style={{ background: color }} />
              {label}
            </p>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section aria-label="Inspector properti">
      <div className="flex items-center justify-between border-b border-zinc-200">
        <h2 className="px-3 py-2 text-xs font-semibold text-zinc-500">Inspector</h2>
        {onCollapse && <PanelToggle side="right" label="Sembunyikan panel inspector" onClick={onCollapse} />}
      </div>
      <div className="p-3">{body}</div>
    </section>
  );
}
