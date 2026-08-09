import http from 'http';
import fs from 'fs';

// Create minimal valid PDF buffer 1
const pdf1 = Buffer.from(`%PDF-1.4
1 0 obj <</Type /Catalog /Pages 2 0 R>> endobj
2 0 obj <</Type /Pages /Kinds [] /Count 1 /Kids [3 0 R]>> endobj
3 0 obj <</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792]>> endobj
xref
0 4
0000000000 65535 f
0000000009 00000 n
0000000056 00000 n
0000000118 00000 n
trailer <</Size 4 /Root 1 0 R>>
startxref
190
%%EOF`);

// Create minimal valid PDF buffer 2
const pdf2 = Buffer.from(`%PDF-1.4
1 0 obj <</Type /Catalog /Pages 2 0 R>> endobj
2 0 obj <</Type /Pages /Kinds [] /Count 1 /Kids [3 0 R]>> endobj
3 0 obj <</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792]>> endobj
xref
0 4
0000000000 65535 f
0000000009 00000 n
0000000056 00000 n
0000000118 00000 n
trailer <</Size 4 /Root 1 0 R>>
startxref
190
%%EOF`);

const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
let bodyParts = [];

bodyParts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="files"; filename="doc1.pdf"\r\nContent-Type: application/pdf\r\n\r\n`));
bodyParts.push(pdf1);
bodyParts.push(Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="files"; filename="doc2.pdf"\r\nContent-Type: application/pdf\r\n\r\n`));
bodyParts.push(pdf2);
bodyParts.push(Buffer.from(`\r\n--${boundary}--\r\n`));

const body = Buffer.concat(bodyParts);

console.log('Sending POST /api/v1/pdf/merge request...');

const req = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/v1/pdf/merge',
  method: 'POST',
  headers: {
    'Content-Type': `multipart/form-data; boundary=${boundary}`,
    'Content-Length': body.length
  }
}, (res) => {
  let responseText = '';
  res.on('data', chunk => responseText += chunk);
  res.on('end', () => {
    console.log('Merge response status:', res.statusCode);
    console.log('Merge response body:', responseText);

    try {
      const json = JSON.parse(responseText);
      const data = json.data || json;
      const downloadUrl = data.downloadUrl;
      console.log('Download URL:', downloadUrl);

      if (downloadUrl) {
        console.log('Testing GET download request to:', downloadUrl);
        http.get(`http://localhost:5000${downloadUrl}`, (dlRes) => {
          console.log('Download GET response status:', dlRes.statusCode);
          console.log('Download GET headers:', dlRes.headers);
          let dlData = [];
          dlRes.on('data', c => dlData.push(c));
          dlRes.on('end', () => {
            const buf = Buffer.concat(dlData);
            console.log('Downloaded file size:', buf.length, 'bytes');
            console.log('First 20 bytes of downloaded file:', buf.slice(0, 20).toString());
          });
        });
      }
    } catch (e) {
      console.error('Error parsing response:', e);
    }
  });
});

req.on('error', err => console.error('Req error:', err));
req.write(body);
req.end();
