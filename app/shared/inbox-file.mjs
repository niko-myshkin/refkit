// Файл картинки от агента (refkit_save с file): что принимаем. Чистая проверка — тестируется без сервера.
export const maxImageBytes = 20 * 1024 * 1024
export const imageExtensions = ['.png', '.jpg', '.jpeg', '.webp', '.gif']

// null — годится; иначе понятная причина для агента
export function imageFileProblem(path, ext, stat) {
  if (!path || !path.startsWith('/')) return 'An absolute file path is required (starting with /).'
  if (!stat) return `No such file: ${path}`
  if (!stat.isFile) return `Not a file: ${path}`
  if (!imageExtensions.includes(String(ext).toLowerCase())) return `Extension ${ext || '(none)'} is not supported: use ${imageExtensions.join(', ')}.`
  if (stat.size === 0) return 'The file is empty.'
  if (stat.size > maxImageBytes) return `The file is ${Math.round(stat.size / 1048576)} MB, the limit is ${maxImageBytes / 1048576} MB.`
  return null
}

// Подборки материалов при пакетном предложении: к чему добавить, не трогая то, что уже есть
export const withBoard = (boards, name) => (boards ?? []).includes(name) ? boards : [...(boards ?? []), name]
