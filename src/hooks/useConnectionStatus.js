import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getWebSocketUrl } from "../api/client";
import { healthUpdated } from "../store/dbSlice";

/**
 * Keeps a WebSocket open to the backend, which pushes periodic health checks
 * for the user's database connections. Reconnects with exponential backoff.
 * Returns whether the live channel itself is up.
 */
const useConnectionStatus = () => {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!token) return undefined;

    let ws;
    let retryTimer;
    let attempts = 0;
    let stopped = false;

    const open = () => {
      ws = new WebSocket(`${getWebSocketUrl()}?token=${encodeURIComponent(token)}`);

      ws.onopen = () => {
        attempts = 0;
        setLive(true);
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (message.type === "status") dispatch(healthUpdated(message));
        } catch {
          /* ignore malformed messages */
        }
      };

      ws.onclose = (event) => {
        setLive(false);
        // 1008 = rejected token: the HTTP 401 handler deals with the session.
        if (stopped || event.code === 1008) return;
        const delay = Math.min(30000, 1000 * 2 ** attempts);
        attempts += 1;
        retryTimer = setTimeout(open, delay);
      };
    };

    open();

    return () => {
      stopped = true;
      clearTimeout(retryTimer);
      if (ws && ws.readyState <= WebSocket.OPEN) ws.close();
    };
  }, [token, dispatch]);

  return live;
};

export default useConnectionStatus;
