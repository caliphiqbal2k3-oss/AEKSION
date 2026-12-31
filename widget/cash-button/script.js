// @@NAME@@ (version 3). Made from widget/cash-button/ in the AEKSION repo: do not edit this copy.
// A small iPhone widget that is only a nice button. @@WHAT@@
// The pictures are inside this file, so it needs no internet.
const LABEL = "@@LABEL@@";
const OPEN = "@@OPEN@@";
const PICS = {
  emerald: "@@EMERALD@@",
  ivory: "@@IVORY@@"
};
const LOOKS = { emerald: { ink: "#FFFFFF", back: "#0B4234" }, ivory: { ink: "#2A2118", back: "#F2EBDF" } };
const asked = String((typeof args !== "undefined" && args.widgetParameter) || "").trim().toLowerCase();
// Emerald one day, ivory the next, the same days as the allowance widget. A colour typed in the widget's Parameter stays.
function dayLook(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % 2 ? "ivory" : "emerald"; }
const look = Object.prototype.hasOwnProperty.call(LOOKS, asked) ? asked : dayLook(new Date());
const w = new ListWidget();
w.backgroundColor = new Color(LOOKS[look].back);
w.backgroundImage = Image.fromData(Data.fromBase64String(PICS[look]));
w.url = OPEN;
w.setPadding(8, 8, 11, 8);
w.addSpacer();
const row = w.addStack();
row.layoutHorizontally();
row.addSpacer();
const t = row.addText(LABEL);
t.font = Font.semiboldSystemFont(17); t.textColor = new Color(LOOKS[look].ink); t.lineLimit = 1; t.minimumScaleFactor = 0.7;
row.addSpacer();
const n = new Date();
w.refreshAfterDate = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 1); // the new day's colour comes soon after midnight
if (config.runsInWidget) { Script.setWidget(w); } else { await w.presentSmall(); }
Script.complete();
