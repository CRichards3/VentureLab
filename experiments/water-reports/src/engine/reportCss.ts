export const REPORT_CSS = `
.ccr{--ink:#17191b;--mid:#4d5350;--line:#c9cdc9;--soft:#eef0ed;--hi:#ffd23f;--bad:#a12b16;box-sizing:border-box;max-width:820px;margin:0 auto;padding:36px 44px 48px;background:#fff;color:var(--ink);font:400 16.5px/1.5 Overpass,"Helvetica Neue",Arial,sans-serif;font-variant-numeric:tabular-nums lining-nums;container-type:inline-size;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.ccr *{box-sizing:border-box}
.ccr p{margin:0 0 .7em;max-width:68ch}.ccr h1,.ccr h2,.ccr h3{line-height:1.15;margin:0;text-wrap:balance;break-after:avoid}
.ccr a{color:inherit;text-decoration-thickness:1.5px;text-underline-offset:3px}
.ccr .flag{max-width:none;margin:0 0 18px;padding:7px 12px 5px;border:2px dashed var(--ink);font-weight:700;font-size:.92em}
.mast{display:flex;justify-content:space-between;gap:24px;align-items:flex-end;border-top:12px solid var(--ink);border-bottom:2px solid var(--ink);padding:16px 0 10px}
.mast h1{font-size:1.45em;font-weight:800}.mast p{margin:3px 0 0!important}.mast .pws{text-align:right;font-size:.86em;line-height:1.35;flex:none}
.ccr .purpose{margin:14px 0 20px}
.ccr .big{font-size:2.65em;line-height:1.08;font-weight:800;letter-spacing:-.018em;margin:0 0 .28em;max-width:24ch;text-wrap:balance}
.ccr mark{background:linear-gradient(var(--hi),var(--hi)) 0 58%/100% 74% no-repeat;color:inherit;padding:0 .08em;margin:0 -.08em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.ccr .also{font-size:1.15em;max-width:56ch}
.blk{position:relative}
.chart{margin:22px 0 18px}.chart h2{font-size:1.05em}
.chart ul{list-style:none;margin:0;padding:0}.chart li,.chead{display:grid;grid-template-columns:11.2em minmax(120px,1fr) 13em;gap:0 14px;align-items:center;font-size:.92em;line-height:1.2}
.chart li{min-height:26px;break-inside:avoid}.chart svg{display:block}.chart .tr{fill:var(--soft)}.chart .fi{fill:#3f4643}.chart .ov{fill:var(--bad)}.chart .li{fill:var(--ink)}
.cn{font-weight:600}.cv{display:grid;grid-template-columns:1fr auto;gap:8px;white-space:nowrap}.cp{color:var(--mid)}.cp.bad{color:var(--bad);font-weight:700}
.axis{position:relative;height:18px}.axis i{position:absolute;transform:translateX(-50%);font-style:normal;font-weight:700;font-size:.92em;bottom:0}
.ccr .fine{font-size:.86em;line-height:1.4;color:var(--mid);margin-top:8px}
.due{border-left:8px solid var(--hi);padding:2px 0 2px 16px;margin:18px 0}.due h2{font-size:1.15em;margin-bottom:6px}.due ul{margin:0;padding:0;list-style:none}.due li{margin:0 0 8px}
.contacts{display:grid;grid-template-columns:1fr 1fr;gap:0 28px;margin:18px 0 10px;font-size:.94em;line-height:1.42}.contacts div{border-top:1px solid var(--line);padding:8px 0 10px}.contacts dt{font-weight:700}.contacts dd{margin:0}
.share{font-size:.94em}
.full h2{font-size:1.5em;font-weight:800;margin:34px 0 8px;letter-spacing:-.01em}
.full h3{font-size:1.1em;margin:14px 0 2px}
.t{width:100%;border-collapse:collapse;font-size:.86em;line-height:1.3;margin:12px 0 10px}
.t th,.t td{text-align:left;vertical-align:top;padding:8px 10px 6px 0;border-bottom:1px solid var(--line);font-weight:400}
.t thead th{border-bottom:2px solid var(--ink);vertical-align:bottom;font-weight:700}.t small{display:block;font-size:.88em;font-weight:400;color:var(--mid);line-height:1.2}
.t .n{white-space:nowrap}.t .n small{white-space:normal;max-width:9em}.t td b{font-size:1.18em}.t tr{break-inside:avoid}.t thead{display:table-header-group}
.t th[scope=row]{width:36%}.t .nm{font-weight:700;font-size:1.08em}.t .un{color:var(--mid)}.t .src{display:block;color:var(--mid);font-size:.94em}
.t .over th,.t .over td{background:#fdf0c2}.t .over th{box-shadow:inset 6px 0 0 var(--hi);padding-left:14px}.t .over .v,.t .over td b{color:var(--bad);font-weight:800}
.ev{margin:0 0 20px;break-inside:auto}.ccr .when{color:var(--mid);margin-bottom:4px}.he{border-left:3px solid var(--ink);padding-left:14px;margin-top:8px}.he p{margin:2px 0 0}
.vul{border:2px solid var(--ink);padding:2px 18px 8px;margin:28px 0 8px;break-inside:avoid}.vul h2{margin-top:14px}
.srcs{margin:0 0 10px;padding-left:20px}
.defs{columns:2;column-gap:30px;font-size:.92em;line-height:1.42}.defs p{break-inside:avoid;margin-bottom:.55em}.units{border-top:1px solid var(--line);padding-top:10px;margin-top:6px}
.gap{background:#fff3c4;outline:1.5px dashed #8a6a00;padding:0 4px}
.ccr .todo{font-size:.86em;font-weight:700;margin:4px 0 12px;padding:4px 0 2px 10px;border-left:4px dotted var(--ink);color:var(--ink);max-width:none}
.end{border-top:2px solid var(--ink);margin-top:34px;padding-top:10px;font-size:.86em;color:var(--mid)}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media screen{@container (max-width:600px){
.mast{display:block!important}.mast .pws{text-align:left!important}.ccr .big{font-size:2.05em}.contacts{grid-template-columns:1fr}.defs{columns:1}
.chart li{grid-template-columns:1fr auto;gap:0 10px;padding:5px 0}.chart svg{grid-column:1/-1;grid-row:2}.cv{display:block;text-align:right;white-space:normal}.cp{margin-left:6px}.chead{grid-template-columns:1fr}.chead span:not(.axis){display:none}
.t,.t tbody,.t tr,.t th[scope=row],.t td{display:block;width:auto}.t thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.t tr{border-bottom:2px solid var(--ink);padding:10px 0}.t th,.t td{border:0;padding:3px 0}.t td{display:grid;grid-template-columns:9.5em 1fr;gap:10px;align-items:baseline}.t td::before{content:attr(data-l);color:var(--mid)}.t .n{white-space:normal}.t td small{grid-column:2}.t .over th,.t .over td{padding-left:14px}.t .over{box-shadow:inset 6px 0 0 var(--hi)}.t .over th{box-shadow:none}
}}
@media screen and (max-width:640px){.ccr{padding:20px 18px 32px;font-size:16px}}
@media print{.ccr{max-width:none;padding:0;font-size:10.4pt;line-height:1.42;container-type:normal}.why{display:none}.summary{break-after:page}.summary p{margin-bottom:.5em}.contacts{margin:10px 0 4px}.contacts div{padding:5px 0 4px}.due{margin:12px 0}.share{font-size:.86em;line-height:1.35}.share .todo,.summary .todo{margin:2px 0 0}.chart li{min-height:19px;font-size:.88em}.chart svg{height:19px}.chart{margin:12px 0 10px}.ccr .fine{margin-bottom:4px}.ccr .purpose{margin:10px 0 12px}.ccr .big{font-size:2.5em}.ccr .also{font-size:1.08em}.due{margin:12px 0}.mast{padding:12px 0 8px}.keep,.defs{break-inside:avoid}.ccr .todo{margin:2px 0 8px}.contacts{grid-template-columns:1.1fr .9fr 1fr 1fr;gap:0 18px;margin:10px 0 4px;font-size:.88em}.ccr .purpose,.ccr .also,.ccr .fine,.share p{max-width:none!important}.todo{break-before:avoid}.full>.blk:first-child h2{margin-top:0}.full h2{margin-top:22px}.ev,.contacts div{break-inside:avoid}.ccr p{break-inside:avoid}}
`;
