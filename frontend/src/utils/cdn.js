const MARK = "/image/upload/";

// Resized, compressed version of a Cloudinary image. Any other URL is returned unchanged.
export const cdn = (url, width) => {
  if (!url || typeof url !== "string" || !url.includes("res.cloudinary.com") || !url.includes(MARK)) return url;
  if (/\/image\/upload\/[a-z]{1,3}_[^/]*\//.test(url)) return url; // already transformed
  const t = ["f_auto", "q_auto"];
  if (width) t.push(`w_${width}`, "c_limit");
  return url.replace(MARK, `${MARK}${t.join(",")}/`);
};