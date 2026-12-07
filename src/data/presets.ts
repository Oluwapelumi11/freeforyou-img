/** Every number here comes from the linked official source. Where the source is silent, `ours` says what we chose. */
export interface PresetItem {
  name: string;
  width: number; height: number; // what we produce
  minKb: number; maxKb: number;
  whole?: boolean; // fit the whole picture on white instead of cropping
  rule: string;
  ours?: string;
}
export interface Preset {
  slug: string; name: string; short: string; heading: string; title: string; description: string;
  source: string; sourceName: string; edition: string;
  items?: PresetItem[];
  /** For bodies that do not allow cropped or edited photos. */
  check?: { minWidth: number; minHeight: number; minKb: number; maxKb: number; jpgOnly: boolean };
  notes: string[];
}

export const presets: Preset[] = [
  {
    slug: 'ibps-photo-signature-size', name: 'IBPS PO/MT', short: 'IBPS PO/MT', heading: 'IBPS photo and signature, at the right size',
    title: 'IBPS Photo and Signature Resizer: 200x230, 140x60', description: 'Make your IBPS photo, signature, thumb impression and declaration match the notified pixels and KB range. Free, nothing uploaded.',
    source: 'https://www.ibps.in/wp-content/uploads/Detailed-Notification_CRP-PO-XVI_Final_V1_30.06.2026.pdf', sourceName: 'IBPS notification, CRP PO/MT-XVI', edition: '30 June 2026',
    items: [
      { name: 'Photo', width: 200, height: 230, minKb: 20, maxKb: 50, rule: '200 × 230 pixels preferred, 20 to 50 KB, light background' },
      { name: 'Signature', width: 140, height: 60, minKb: 10, maxKb: 20, whole: true, rule: '140 × 60 pixels preferred, 10 to 20 KB, black ink on white paper' },
      { name: 'Left thumb impression', width: 240, height: 240, minKb: 20, maxKb: 50, whole: true, rule: '240 × 240 pixels, 20 to 50 KB' },
      { name: 'Handwritten declaration', width: 800, height: 400, minKb: 50, maxKb: 100, whole: true, rule: '800 × 400 pixels, 50 to 100 KB' },
    ],
    notes: ['Do not sign in capital letters.', 'You also have to take a live photo during the application.', 'These numbers are for PO/MT. Other IBPS exams can differ, so check your own notification.'],
  },
  {
    slug: 'neet-photo-size', name: 'NEET UG', short: 'NEET UG', heading: 'Get your NEET photo and signature ready',
    title: 'NEET Photo and Signature Size in KB: Free Resizer', description: 'Resize your NEET UG photo to 10 to 200 KB and signature to 10 to 100 KB, without stretching. Free, and nothing is uploaded.',
    source: 'https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2026/02/202602081576322299.pdf', sourceName: 'NTA NEET UG 2026 information bulletin', edition: 'February 2026',
    items: [
      { name: 'Photo', width: 413, height: 531, minKb: 10, maxKb: 200, rule: 'JPG, 10 to 200 KB, white background, face filling 80% with ears visible', ours: 'The bulletin gives no pixel size, so we use passport shape: 413 × 531.' },
      { name: 'Signature', width: 600, height: 200, minKb: 10, maxKb: 100, whole: true, rule: 'JPG, 10 to 100 KB', ours: 'The bulletin gives no pixel size, so we use 600 × 200.' },
    ],
    notes: ['This is the 2026 bulletin. Check the 2027 one when it is published.', 'Computer-made or distorted photos are refused. This tool crops and resizes only: it never stretches your face or replaces the background.', 'You also have to take a live photo.'],
  },
  {
    slug: 'jee-main-photo-size', name: 'JEE Main', short: 'JEE Main', heading: 'JEE Main photo and signature, ready to upload',
    title: 'JEE Main 2027 Photo and Signature Size: Free Resizer', description: 'Make your JEE Main 2027 photo 10 to 200 KB and signature 10 to 100 KB in one step. Free, and nothing is uploaded.',
    source: 'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/10/202610241890224107.pdf', sourceName: 'NTA JEE Main 2027 information bulletin', edition: 'October 2026',
    items: [
      { name: 'Photo', width: 413, height: 531, minKb: 10, maxKb: 200, rule: 'Colour JPG, 10 to 200 KB, white background, 80% face including ears', ours: 'The bulletin gives no pixel size, so we use passport shape: 413 × 531.' },
      { name: 'Signature', width: 600, height: 200, minKb: 10, maxKb: 100, whole: true, rule: 'JPG, 10 to 100 KB', ours: 'The bulletin gives no pixel size, so we use 600 × 200.' },
    ],
    notes: ['A separate live photo is also required.', 'Take the photo in front of a white wall. This tool does not change the background.'],
  },
  {
    slug: 'gate-photo-signature-size', name: 'GATE', short: 'GATE', heading: 'GATE photo and signature within the limits',
    title: 'GATE 2027 Photo and Signature Size: Free Resizer', description: 'Fit your GATE 2027 photo and signature inside the pixel, shape and KB limits. Free, and nothing is uploaded.',
    source: 'https://gate2027.iitm.ac.in/photograph_and_signature', sourceName: 'GATE 2027, IIT Madras', edition: '2027 cycle',
    items: [
      { name: 'Photo', width: 480, height: 640, minKb: 5, maxKb: 600, rule: 'JPG, 200 × 260 to 530 × 690 pixels, 5 to 600 KB, white background, face 60 to 70% of the image', ours: 'We use 480 × 640, inside the allowed range and shape.' },
      { name: 'Signature', width: 520, height: 160, minKb: 3, maxKb: 300, whole: true, rule: 'JPG, 250 × 80 to 580 × 180 pixels, 3 to 300 KB, black or dark blue ink filling 70 to 80%', ours: 'We use 520 × 160, inside the allowed range and shape.' },
    ],
    notes: ['The guidelines also mention live photo capture.', 'Trim your signature first, so it fills most of the box.'],
  },
  {
    slug: 'upsc-photo-size', name: 'UPSC', short: 'UPSC', heading: 'A UPSC photo that fits the size rules',
    title: 'UPSC Photo Size 20KB to 200KB: Free Resizer', description: 'Crop and resize your UPSC photo to 20 to 200 KB with your face large enough. Free, and nothing is uploaded.',
    source: 'https://upsconline.nic.in/caf/assets/PDF/instruction-photo-signature-upload-upsc.pdf', sourceName: 'UPSC photo and signature instructions', edition: 'undated, read December 2026',
    items: [{ name: 'Photo', width: 413, height: 531, minKb: 20, maxKb: 200, rule: 'JPG, 20 to 200 KB, plain white background, face at least 75% of the area with both ears visible', ours: 'The instructions give no photo pixel size, so we use 413 × 531.' }],
    notes: ['Rename the file to “photo” before uploading.', 'The live photo you take must match this one.', 'UPSC wants three signatures stacked in one image, 20 to 100 KB. Its pixel rule is unclear, so follow the official instructions for that.'],
  },
  {
    slug: 'oci-photo-signature-size', name: 'OCI card', short: 'OCI card', heading: 'OCI photo and signature at the right size',
    title: 'OCI Photo and Signature Size: Free Resizer', description: 'Make a square OCI photo and a 3:1 signature under 200 KB. Includes the background rule people miss. Free, nothing uploaded.',
    source: 'https://ociservices.gov.in/onlineOCI/faq', sourceName: 'OCI portal FAQ', edition: 'undated, read December 2026',
    items: [
      { name: 'Photo', width: 600, height: 600, minKb: 0, maxKb: 200, rule: 'JPG, square, 200 × 200 to 900 × 900 pixels, up to 200 KB, plain light background that is not white', ours: 'We use 600 × 600.' },
      { name: 'Signature', width: 600, height: 200, minKb: 0, maxKb: 200, whole: true, rule: 'JPG, up to 200 KB. The Indian Embassy in the US adds: three times as wide as it is high, 200 × 67 to 900 × 300 pixels', ours: 'We use 600 × 200.' },
    ],
    notes: ['The background must be plain and light, but not white. This is easy to miss.', 'Do not retouch the photo.'],
  },
  {
    slug: 'india-e-visa-photo-size', name: 'India e-Visa', short: 'India e-Visa', heading: 'A square photo for your India e-Visa',
    title: 'India e-Visa Photo Size: Make a Square JPG Free', description: 'Crop your photo to the square JPG the India e-Visa form needs, between 10 KB and 1 MB. Free, and nothing is uploaded.',
    source: 'https://indianvisaonline.gov.in/evisa/tvoa.html', sourceName: 'Indian e-Visa portal', edition: 'undated, read December 2026',
    items: [{ name: 'Photo', width: 800, height: 800, minKb: 10, maxKb: 1000, rule: 'JPEG, height equal to width, 10 KB to 1 MB, plain light or white background, no borders', ours: 'The portal gives no pixel size, so we use 800 × 800.' }],
    notes: ['Your passport page is uploaded separately as a PDF of 10 to 300 KB.', 'Apply only on the official government site linked below.'],
  },
  {
    slug: 'china-visa-photo-size', name: 'China visa', short: 'China visa', heading: 'A China visa photo at exactly 354 × 472',
    title: 'China Visa Digital Photo Size 354x472: Free Resizer', description: 'Make a 354 x 472 pixel JPG between 40 and 120 KB for the China visa form. Free, and nothing is uploaded.',
    source: 'https://bio.visaforchina.cn/BFS4_EN/qianzhengyewu/jichuzhishi/changjianwenti/552366441689649176.html', sourceName: 'Chinese Visa Application Service Center FAQ', edition: '26 August 2026',
    items: [{ name: 'Photo', width: 354, height: 472, minKb: 40, maxKb: 120, rule: 'JPEG, 40 to 120 KB, white or near-white background, no border', ours: 'One official page says at least 354 × 472 and another says no more, so exactly 354 × 472 meets both.' }],
    notes: ['Leave a gap of 10 to 70 pixels above your hair.', 'The photo should be less than six months old.'],
  },
  {
    slug: 'iec-canada-photo-size', name: 'International Experience Canada', short: 'Canada IEC work permit', heading: 'A photo for your IEC work permit',
    title: 'IEC Canada Digital Photo Size 420x540: Free Resizer', description: 'Make a digital photo for an International Experience Canada work permit: 420 x 540 or larger, 60 to 240 KB. Free.',
    source: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/work-canada/iec/apply-work-permit.html', sourceName: 'Government of Canada, IEC work permit', edition: '1 December 2026',
    items: [{ name: 'Photo', width: 700, height: 900, minKb: 60, maxKb: 240, rule: 'JPEG, at least 420 × 540 pixels, ideally 240 KB and not under 60 KB', ours: 'We use 700 × 900, the same shape with more detail.' }],
    notes: ['This is for International Experience Canada only. PR cards need a photo from a commercial photographer.'],
  },
  {
    slug: 'uk-passport-photo-checker', name: 'UK passport', short: 'UK passport', heading: 'Check your UK passport photo before you apply',
    title: 'UK Passport Digital Photo Checker: Size and Pixels', description: 'Check that your digital photo meets the UK passport size rules, without changing it. Free, and nothing is uploaded.',
    source: 'https://www.gov.uk/photos-for-passports/digital-photos', sourceName: 'GOV.UK passport photo rules', edition: 'read December 2026',
    check: { minWidth: 600, minHeight: 750, minKb: 50, maxKb: 10000, jpgOnly: false },
    notes: ['Do not crop the photo yourself.', 'The photo must not be changed by software, so this page only checks it.', 'Use a plain, light background.'],
  },
  {
    slug: 'uk-visa-photo-checker', name: 'UK visa', short: 'UK visa', heading: 'Check your UK visa photo before you apply',
    title: 'UK Visa Digital Photo Checker: Size and Pixels', description: 'Check that your digital photo meets the UK visa size rules, without changing it. Free, and nothing is uploaded.',
    source: 'https://www.gov.uk/guidance/how-to-take-a-photo-for-a-visa-application-or-permission', sourceName: 'GOV.UK visa photo guidance', edition: '12 February 2026',
    check: { minWidth: 600, minHeight: 750, minKb: 50, maxKb: 6000, jpgOnly: true },
    notes: ['The photo must not be altered by software, mirrored or scanned, so this page only checks it.', 'Do not reuse the photo from your passport.', 'Show your head, shoulders and upper body against a plain, light background.'],
  },
];
