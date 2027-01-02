import { useEffect, useState } from 'react';

export function Avatar({ user, className = '', as: Tag = 'div', ...rest }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  useEffect(() => { setPhotoFailed(false); }, [user?.photoURL]);

  const name = (user?.displayName || user?.email || 'A').trim();
  const initial = (Array.from(name)[0] || 'A').toUpperCase();
  const photo = user?.photoURL && !photoFailed ? user.photoURL : '';

  return (
    <Tag className={`${className} ${photo ? 'has-photo' : 'has-initials'}`.trim()} {...rest}>
      {photo
        ? <img src={photo} alt="" referrerPolicy="no-referrer" decoding="async" onError={() => setPhotoFailed(true)} />
        : <b aria-hidden="true">{initial}</b>}
    </Tag>
  );
}
