import fs from 'fs';
import path from 'path';

// Read the attached CSV file
const csvContent = fs.readFileSync('./attached_assets/filtered_companies_1753982045826.csv', 'utf8');
const lines = csvContent.split('\n').filter(line => line.trim());

if (lines.length < 2) {
  console.log("CSV file must have header and at least one data row");
  process.exit(1);
}

const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
console.log("Headers found:", headers);

// Process CSV data
const contacts = [];
let processedCount = 0;
let errorCount = 0;

for (let i = 1; i < Math.min(lines.length, 10001); i++) { // Process up to 10,000 records
  try {
    const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
    const contactData = {};

    headers.forEach((header, index) => {
      const value = values[index] || '';
      // Map CSV headers to our schema fields
      switch (header.toUpperCase()) {
        case 'DOT_NUMBER':
          contactData.dotNumber = value;
          break;
        case 'LEGAL_NAME':
          contactData.legalName = value;
          break;
        case 'DBA_NAME':
          contactData.dbaName = value;
          break;
        case 'PHY_CITY':
          contactData.phyCity = value;
          break;
        case 'PHY_STATE':
          contactData.phyState = value;
          break;
        case 'TELEPHONE':
          contactData.telephone = value;
          break;
        case 'EMAIL_ADDRESS':
          contactData.emailAddress = value;
          break;
        case 'DRIVER_TOTAL':
          contactData.driverTotal = parseFloat(value) || 0;
          break;
      }
    });

    if (contactData.dotNumber && contactData.legalName) {
      contacts.push(contactData);
      processedCount++;
    }
  } catch (error) {
    console.error(`Error processing line ${i}:`, error);
    errorCount++;
  }
}

console.log(`Processed ${processedCount} valid contacts with ${errorCount} errors`);
console.log(`Sample contact:`, contacts[0]);

// Write processed data to a file for upload
fs.writeFileSync('./processed_contacts.json', JSON.stringify(contacts, null, 2));
console.log(`Saved ${contacts.length} contacts to processed_contacts.json`);