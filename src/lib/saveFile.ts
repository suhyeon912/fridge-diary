// 폰(앱): 임시 폴더에 쓰고 공유 시트로 넘겨요 (파일에 저장 · 카톡 · 메일 등).
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function saveFile(name: string, bytes: Uint8Array, mime: string) {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(bytes);
  await Sharing.shareAsync(file.uri, { mimeType: mime, UTI: 'org.openxmlformats.spreadsheetml.sheet', dialogTitle: name });
}
