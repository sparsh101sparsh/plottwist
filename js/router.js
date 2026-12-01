export function route() {
  try { 
     const [page = "library", id="",tab="", item = "", extra=""] =
      (location.hash.slice(1) || "library").split("/").map(decodeURIComponent);
    return {page, id, tab, item,extra };
  } catch {
    return { page:"library" , id: "",tab: "", item: "", extra:"" };
  }
}

export function go(page, ...parts) {
    location.hash= [page,...parts].map(encodeURIComponent).join("/");
}
