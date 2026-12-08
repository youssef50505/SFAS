// Production build (ng build --configuration production).
// The API is served from the same origin: nginx proxies /api to the backend,
// so the app ships without a hardcoded host. Change the backend by pointing
// nginx at another service instead of editing this file.
export const environment = {
  production: true,
  apiUrl: ''
};
