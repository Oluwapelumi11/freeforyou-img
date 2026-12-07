export interface ToolLink { says: string; fix: string; href: string; words?: string }
export interface Group { name: string; tools: ToolLink[] }

export const groups: Group[] = [
  { name: 'The form rejected it', tools: [
    { says: 'File size must be less than 50 KB', fix: 'Compress a photo to an exact size', href: '/compress-image-to-kb/', words: 'reduce size jpg jpeg' },
    { says: 'Photo must be 200 × 230 pixels, 300 DPI', fix: 'Set exact dimensions and DPI', href: '/resize-image-pixels-dpi/', words: 'width height cm' },
    { says: 'Photo does not meet requirements', fix: 'Pick your exam or visa', href: '/photo-rules/', words: 'ibps neet jee gate upsc oci visa passport uk china canada india exam' },
    { says: 'Background must be white', fix: 'Change the background of a portrait', href: '/white-background-id-photo/', words: 'remove background blue red passport' },
    { says: 'Upload your signature', fix: 'Turn a photo of it into a clean file', href: '/clean-signature-photo/' },
    { says: 'Photo and signature in one file', fix: 'Join them into one image', href: '/join-photo-and-signature/' },
    { says: 'Name and date must be on the photo', fix: 'Print them underneath', href: '/add-name-date-to-photo/' },
    { says: 'Invalid file format', fix: 'Find out why and fix it', href: '/fix-invalid-image-file/' },
    { says: 'Bring two passport photos', fix: 'Put several on one print', href: '/passport-photos-print-sheet/' },
  ] },
  { name: 'They want your ID or papers', tools: [
    { says: 'Send a copy of your ID', fix: 'Stamp it so it is harder to misuse', href: '/watermark-id-copy/', words: 'watermark passport nin aadhaar' },
    { says: 'You can hide the ID number', fix: 'Black it out permanently', href: '/black-out-id-number/' },
    { says: 'Front and back on one page', fix: 'Make a PDF at card size', href: '/id-card-front-back-one-page/' },
    { says: 'Scan this and send it', fix: 'Turn a phone photo into a flat, white scan', href: '/photo-to-scan/', words: 'scanner pdf document' },
    { says: 'Send me the whole chat', fix: 'Join screenshots into one long image', href: '/join-screenshots/' },
    { says: 'Send me the original photo', fix: 'Remove its location first', href: '/remove-location-from-photo/' },
  ] },
  { name: 'It will not open or send', tools: [
    { says: 'I can’t open your iPhone photos', fix: 'Convert HEIC to JPG in bulk', href: '/heic-to-jpg/', words: 'apple heif' },
    { says: 'This picture is a WebP', fix: 'Convert it to JPG or PNG', href: '/webp-to-jpg/' },
    { says: 'Attachments are too large', fix: 'Shrink photos to fit one email', href: '/compress-photos-for-email/' },
  ] },
  { name: 'You are selling or printing', tools: [
    { says: 'How much is this one?', fix: 'Put prices on product photos', href: '/add-price-to-photos/' },
    { says: 'Image must be square', fix: 'Square a whole folder without cropping', href: '/make-photos-square/' },
    { says: 'Will it look blurry?', fix: 'Check how large a photo can print', href: '/photo-print-size-checker/' },
    { says: 'We only have an A4 printer', fix: 'Split a poster across pages', href: '/print-large-poster-on-a4/' },
    { says: 'Main image must have a pure white background', fix: 'Turn off-white into pure white', href: '/pure-white-background/', words: 'amazon product listing 255' },
    { says: 'What changed in this proof?', fix: 'Compare two versions', href: '/compare-two-images/', words: 'difference designer packaging proofreader print' },
  ] },
  { name: 'You have to prove it or report it', tools: [
    { says: 'Number your exhibits', fix: 'Make an exhibit PDF with an index', href: '/exhibit-stamp-photos/', words: 'lawyer legal court bates evidence tribunal paralegal' },
    { says: 'Send the site photos with notes', fix: 'Build a photo report', href: '/site-photo-report/', words: 'engineer surveyor inspector insurance adjuster construction snagging pdf' },
    { says: 'When was this taken?', fix: 'Stamp the real date on your photos', href: '/add-date-time-stamp-to-photos/', words: 'timestamp gps exif' },
    { says: 'What size is that crack?', fix: 'Measure it from a photo', href: '/measure-from-photo/', words: 'surveyor builder dimensions' },
    { says: 'Show me before and after', fix: 'Line up both photos', href: '/align-before-after-photos/', words: 'dentist clinic trainer contractor' },
    { says: 'Which job is IMG_4821?', fix: 'Rename a folder by date and job', href: '/rename-photos-by-date/', words: 'bulk exif' },
    { says: 'Which part do you mean?', fix: 'Number the parts in a photo', href: '/number-parts-on-photo/', words: 'callout label annotate manual mechanic defect' },
    { says: 'How many are there?', fix: 'Count things in a photo', href: '/count-objects-in-photo/', words: 'colony stock pipes logs cells counter inventory' },
  ] },
  { name: 'You are publishing research', tools: [
    { says: 'Figures must be 300 DPI TIFF', fix: 'Convert at the right printed width', href: '/journal-figure-dpi-tiff/', words: 'scientist paper manuscript' },
    { says: 'Combine panels A to D', fix: 'Join and label them', href: '/combine-figure-panels/', words: 'scientist multi-panel' },
    { says: 'Scale bar is missing', fix: 'Add an accurate one', href: '/add-scale-bar-to-image/', words: 'microscope biology scientist' },
    { says: 'Is this readable if you are colour-blind?', fix: 'Check your figure', href: '/color-blind-image-checker/', words: 'accessibility designer color chart map' },
    { says: 'The raw data is not available', fix: 'Read the numbers off a graph', href: '/get-data-from-graph-image/', words: 'plot digitizer csv meta-analysis engineer extract' },
  ] },
  { name: 'You make things', tools: [
    { says: 'The engraving came out muddy', fix: 'Prepare a photo for your laser', href: '/photo-for-laser-engraving/', words: 'lightburn dither' },
    { says: 'I need a halftone, not a RIP', fix: 'Make screen printing dots', href: '/halftone-for-screen-printing/', words: 't-shirt lpi' },
    { says: 'Make the stencil 12 cm tall', fix: 'Turn artwork into lines at real size', href: '/tattoo-stencil-maker/', words: 'line art trace' },
    { says: 'How do I get this onto a wall?', fix: 'Put a drawing grid on it', href: '/drawing-grid-on-photo/', words: 'artist painter mural' },
    { says: 'Could you stitch this?', fix: 'Make a cross stitch or bead pattern', href: '/photo-to-cross-stitch-pattern/', words: 'embroidery perler hama craft' },
    { says: 'The transfer has a rough white edge', fix: 'Remove semi-transparent pixels', href: '/fix-dtf-transparent-edges/', words: 'dtf t-shirt transfer png printing' },
    { says: 'Print this photo so it glows', fix: 'Make a lithophane STL', href: '/photo-to-lithophane-stl/', words: '3d printer printing' },
  ] },
];
