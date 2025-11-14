export const loadAuthInfo = () => {
  if (typeof window === 'undefined') {
    return { token: null, user: null };
  }

  const storages = [window.localStorage, window.sessionStorage];
  for (const storage of storages) {
    try {
      const token = storage.getItem('authToken');
      if (!token) {
        continue;
      }

      const rawUser = storage.getItem('authUser');
      let user = null;
      if (rawUser) {
        try {
          user = JSON.parse(rawUser);
        } catch (error) {
          console.warn('Failed to parse authUser from storage:', error);
        }
      }

      return { token, user };
    } catch (error) {
      console.warn('Unable to access storage:', error);
    }
  }

  return { token: null, user: null };
};

export const clearAuthInfo = () => {
  if (typeof window === 'undefined') {
    return;
  }

  const storages = [window.localStorage, window.sessionStorage];
  for (const storage of storages) {
    try {
      storage.removeItem('authToken');
      storage.removeItem('authUser');
    } catch (error) {
      console.warn('Unable to clear storage:', error);
    }
  }
};

export const saveAuthInfo = ({ token, user }, rememberMe = false) => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const primaryStorage = rememberMe ? window.localStorage : window.sessionStorage;
    const secondaryStorage = rememberMe ? window.sessionStorage : window.localStorage;

    if (token) {
      primaryStorage.setItem('authToken', token);
    }
    if (user) {
      primaryStorage.setItem('authUser', JSON.stringify(user));
    }

    secondaryStorage.removeItem('authToken');
    secondaryStorage.removeItem('authUser');
  } catch (error) {
    console.warn('Failed to persist auth info:', error);
  }
};



