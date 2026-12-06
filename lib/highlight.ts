/* VS Code style highlighting, done once at build time instead of in the browser. */
type Rule = [RegExp, string];

const RULES: Record<string, Rule[]> = {
  ts: [[/\/\/.*$/, "com"], [/'[^']*'|"[^"]*"/, "str"], [/\b\d+(\.\d+)?\b/, "num"],
    [/\b(const|let|var|function|return|import|export|from|type|interface)\b/, "kw"],
    [/\b(if|else|for|while)\b/, "ctl"], [/[A-Za-z_$][\w$]*(?=\s*:)/, "var"], [/[A-Za-z_$][\w$]*(?=\s*\()/, "fn"]],
  sh: [[/#.*$/, "com"], [/^\$ /, "prompt"], [/'[^']*'|"[^"]*"/, "str"], [/(^|\|\s*|\$ )[A-Za-z0-9_./-]+/, "fn"],
    [/\s--?[A-Za-z][\w-]*/, "flag"], [/\b\d+(:\d+)?\b/, "num"], [/\$[A-Z_]+|\$PWD/, "var"]],
  text: [[/\b\d[\d,.]*%?/, "num"], [/^[A-Z][A-Za-z ]+?(?=\s{2,}[A-Z])/, "type"], [/\b(Accuracy|Median error)\b/, "type"], [/\(.*?\)/, "com"]],
};

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unesc = (t: string) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

function hl(line: string, rules: Rule[]): string {
  let out = "", rest = line, guard = 0;
  while (rest.length && guard++ < 500) {
    let best: { i: number; t: string; c: string } | null = null;
    for (const [re, c] of rules) {
      const m = new RegExp(re.source, "m").exec(rest);
      if (m && m[0].length && (!best || m.index < best.i)) best = { i: m.index, t: m[0], c };
    }
    if (!best) { out += esc(rest); break; }
    out += esc(rest.slice(0, best.i));
    let tok = best.t;
    if (best.c === "fn") {
      const lead = tok.match(/^(\|\s*|\$ )/);
      if (lead) { out += lead[0] === "$ " ? '<span class="tk-prompt">$ </span>' : esc(lead[0]); tok = tok.slice(lead[0].length); }
    }
    out += `<span class="tk-${best.c}">${esc(tok)}</span>`;
    rest = rest.slice(best.i + best.t.length);
    rules = rules.map(([re, c]) => (c === "prompt" ? [/(?!)/, c] : [re, c]));
  }
  return out;
}

export function highlightArticle(html: string): string {
  return html.replace(/<pre class="code" data-lang="(\w+)">([\s\S]*?)<\/pre>/g, (_, lang: string, body: string) => {
    const rules = RULES[lang] ?? RULES.text;
    const src = unesc(body.replace(/<[^>]+>/g, "")).replace(/\n$/, "");
    const lines = src.split("\n").map((l) => {
      const r = lang === "sh" && !/^\$ /.test(l) ? rules.filter(([, c]) => c !== "fn") : rules;
      return `<span class="line">${hl(l, r)}</span>`;
    }).join("");
    const label = lang === "sh" ? "bash" : lang === "ts" ? "apps.ts" : "output";
    const aria = lang === "sh" ? "Terminal commands" : lang === "ts" ? "Code: apps.ts" : "Output";
    return `<div class="codebox"><div class="codebox-bar" aria-hidden="true"><i></i><i></i><i></i><span>${label}</span></div><pre class="code" data-lang="${lang}" tabindex="0" aria-label="${aria}, scrollable">${lines}</pre></div>`;
  });
}
