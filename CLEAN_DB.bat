@echo off
echo ========================================
echo   Cleaning old data from database
echo ========================================
echo.
cd backend
node -e "var {pool}=require('./database/init');async function run(){var c=await pool.connect();try{await c.query('DELETE FROM popular_pairs');await c.query('DELETE FROM reviews');await c.query('DELETE FROM faq');await c.query('DELETE FROM stats');await c.query('DELETE FROM settings');console.log('Old data deleted');await c.query('DELETE FROM admins');console.log('Admin reset');} finally{c.release();await pool.end();}}run().then(function(){console.log('Done! Now run: npm run db:seed');process.exit(0);}).catch(function(e){console.log('Error:',e.message);process.exit(1);});"
cd ..
echo.
echo Now run: cd backend
echo          npm run db:seed
echo Then restart START.bat
echo.
pause
