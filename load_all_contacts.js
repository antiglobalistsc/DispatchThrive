import fs from 'fs';
import pkg from 'pg';
const { Pool } = pkg;

async function loadAllContacts() {
  // Database connection
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('Reading CSV file...');
    const csvContent = fs.readFileSync('attached_assets/filtered_companies_1753982045826.csv', 'utf8');
    const lines = csvContent.split('\n').filter(line => line.trim());
    
    console.log(`Total lines in CSV: ${lines.length}`);
    console.log('Header:', lines[0]);

    // Skip header and first 100 records (since we already have 65, start from 101)
    const contactsToProcess = lines.slice(101); // Skip header + first 100
    console.log(`Processing ${contactsToProcess.length} remaining contacts...`);

    let processedCount = 0;
    let skippedCount = 0;
    let batchSize = 500; // Smaller batches for better performance
    
    for (let i = 0; i < contactsToProcess.length; i += batchSize) {
      const batch = contactsToProcess.slice(i, i + batchSize);
      const prospects = [];
      
      for (const line of batch) {
        try {
          const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
          
          // Validate required fields
          if (!values[0] || !values[1]) { // DOT_NUMBER and LEGAL_NAME
            skippedCount++;
            continue;
          }

          const prospect = {
            companyName: values[1] || '', // LEGAL_NAME
            contactName: values[2] || values[1] || '', // DBA_NAME or LEGAL_NAME
            email: values[6] || '', // EMAIL_ADDRESS
            phone: values[5] || '', // TELEPHONE
            address: `${values[3] || ''}, ${values[4] || ''}`.trim().replace(/^,\s*|,\s*$/g, ''), // PHY_CITY, PHY_STATE
            city: values[3] || '', // PHY_CITY
            state: values[4] || '', // PHY_STATE
            dotNumber: values[0] || '', // DOT_NUMBER
            equipmentType: values[7] ? `${values[7]} driver${parseFloat(values[7]) > 1 ? 's' : ''}` : '', // DRIVER_TOTAL
            leadSource: 'CSV Import',
            priority: 'medium',
            status: 'new'
          };

          prospects.push(prospect);
        } catch (error) {
          console.error(`Error processing line: ${line}`, error.message);
          skippedCount++;
        }
      }

      // Bulk insert batch
      if (prospects.length > 0) {
        try {
          const placeholders = prospects.map((_, index) => {
            const baseIndex = index * 12;
            return `($${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4}, $${baseIndex + 5}, $${baseIndex + 6}, $${baseIndex + 7}, $${baseIndex + 8}, $${baseIndex + 9}, $${baseIndex + 10}, $${baseIndex + 11}, $${baseIndex + 12})`;
          }).join(', ');

          const values = prospects.flatMap(p => [
            p.companyName,
            p.contactName,
            p.email,
            p.phone,
            p.address,
            p.city,
            p.state,
            p.dotNumber,
            p.equipmentType,
            p.leadSource,
            p.priority,
            p.status
          ]);

          const insertQuery = `
            INSERT INTO prospects (
              company_name, contact_name, email, phone, address, city, state, 
              dot_number, equipment_type, lead_source, priority, status
            ) VALUES ${placeholders}
          `;

          const result = await pool.query(insertQuery, values);
          processedCount += prospects.length;
          
          console.log(`Batch ${Math.floor(i/batchSize) + 1}: Processed ${prospects.length} prospects. Total processed: ${processedCount}`);
        } catch (error) {
          console.error(`Error inserting batch: ${error.message}`);
          skippedCount += prospects.length;
        }
      }
    }

    // Get final count
    const countResult = await pool.query('SELECT COUNT(*) as total FROM prospects');
    const totalProspects = countResult.rows[0].total;

    console.log('\n=== IMPORT COMPLETE ===');
    console.log(`Total prospects in database: ${totalProspects}`);
    console.log(`Newly processed: ${processedCount}`);
    console.log(`Skipped: ${skippedCount}`);
    console.log(`CSV total records: ${contactsToProcess.length}`);

  } catch (error) {
    console.error('Error loading contacts:', error);
  } finally {
    await pool.end();
  }
}

// Run the import
loadAllContacts().catch(console.error);