// Reduz uma imagem para no máximo `max` px no maior lado e devolve um data URL JPEG.
// Mantém fichas e avatares pequenos o bastante para o localStorage e para o
// limite de corpo do express.json() no backend (100 KB por padrão).
export function shrinkImage(file, max = 256, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(img.src); reject(new Error('Não foi possível ler essa imagem.')); };
    img.src = URL.createObjectURL(file);
  });
}
