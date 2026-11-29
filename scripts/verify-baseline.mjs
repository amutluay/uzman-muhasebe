import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { singleFileHTML, manifest } from './project.mjs';

// İlk taşıma için isteğe bağlı kontrol. Gelecekteki bilinçli arayüz değişiklikleri
// bu karşılaştırmayı değiştirir; günlük testlerin/CI'ın parçası değildir.
const hash = createHash('sha256').update(singleFileHTML()).digest('hex');
assert.equal(hash, manifest.baselineSha256,
  'Üretilen tek dosya ilk referanstan farklı. Arayüz düzenlemesinden sonra bu beklenebilir.');
console.log('Tek dosyalı çıktı, orijinal index.html ile bayt düzeyinde aynı.');
