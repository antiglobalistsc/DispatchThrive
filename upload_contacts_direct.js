import fs from 'fs';

// Read the processed contacts
const contacts = JSON.parse(fs.readFileSync('./processed_contacts.json', 'utf8'));

console.log(`Found ${contacts.length} contacts to upload`);

// Upload contacts in batches via API
const uploadBatch = async (batch, batchNumber) => {
  try {
    console.log(`Uploading batch ${batchNumber} with ${batch.length} contacts...`);
    
    const response = await fetch('http://localhost:5000/api/admin/upload-contacts-batch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ contacts: batch }),
    });
    
    const result = await response.json();
    console.log(`Batch ${batchNumber} result:`, result);
    return result;
  } catch (error) {
    console.error(`Error uploading batch ${batchNumber}:`, error);
    return { success: false, error: error.message };
  }
};

// Process in batches of 100
const batchSize = 100;
const batches = [];
for (let i = 0; i < contacts.length; i += batchSize) {
  batches.push(contacts.slice(i, i + batchSize));
}

console.log(`Processing ${batches.length} batches...`);

// Upload all batches
let totalProcessed = 0;
for (let i = 0; i < batches.length; i++) {
  const result = await uploadBatch(batches[i], i + 1);
  if (result.success) {
    totalProcessed += result.processedCount || batches[i].length;
  }
  // Small delay between batches
  await new Promise(resolve => setTimeout(resolve, 100));
}

console.log(`Total processed: ${totalProcessed} contacts`);