// Piccoli archivi del dispositivo, sempre protetti: in navigazione privata o con i dati bloccati non si rompe nulla.
/** Memoria della scheda (sessionStorage): mondo scelto, trasmissione da riprendere. */
export const memo = {
  get(k){ try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v){ try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* */ } },
};
/** Questo dispositivo è seduto al tavolo CODE (ha un posto da giocatore)? */
export const seated = (code) => { try { return !!localStorage.getItem(`tavolata.seduto.${code}`); } catch { return false; } };
