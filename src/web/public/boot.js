/*
 * Applies the person's stored choices before the first paint, so the loading screen and the app
 * open in the theme, colour and accessibility they chose: no flash of the device's theme first.
 * A file of its own because the content security policy allows no inline script. It reads only
 * known values; the app applies the same marks again when it starts (ui/Theme, ui/Accent,
 * ui/Layout, ui/Accessibility): keep the keys and values here in step with those files.
 */
(() => {
  const root = document.documentElement.dataset;
  const read = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const theme = read("madar:theme");
  if (theme === "light" || theme === "dark") root.theme = theme;
  const accent = read("madar:accent");
  if (["indigo", "purple", "pink", "orange", "green", "teal", "graphite"].includes(accent)) {
    root.accent = accent;
  }
  if (read("madar:layout") === "top") root.nav = "top";
  if (read("madar:sidebar") === "collapsed") root.sidebar = "collapsed";
  try {
    const access = JSON.parse(read("madar:accessibility") ?? "{}") ?? {};
    if (access.strongFocus === true) root.focus = "strong";
    if (["90", "110", "125", "150"].includes(access.textSize)) root.text = access.textSize;
    if (access.lessMotion === true) root.motion = "reduce";
    if (access.moreContrast === true) root.contrast = "more";
    if (access.underlineLinks === true) root.links = "underline";
  } catch {
    // A damaged value: the app starts from its defaults.
  }
})();
