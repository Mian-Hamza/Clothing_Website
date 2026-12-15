import { useCallback, useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../services/api";

export default function useApi(url, params, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled); // true only until the first response
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const key = JSON.stringify(params || {});
  const seq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current; // ignore out-of-order responses
    setRefreshing(true);
    setError("");
    try {
      const res = await api.get(url, { params: JSON.parse(key) });
      if (id === seq.current) setData(res.data);
    } catch (err) {
      if (id === seq.current) setError(getErrorMessage(err, "Could not load data"));
    } finally {
      if (id === seq.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [url, key]);

  useEffect(() => {
    if (enabled) load();
  }, [load, enabled]);

  return { data, setData, loading, refreshing, error, reload: load };
}