/** تحميل بيانات الحلقات من data.json، دائمًا بأحدث نسخة من الشبكة. */
export async function loadQueue() {
  const response = await fetch('data.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}
