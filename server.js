const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());

const logFile = './deal_log.json';

// Вебхук Bitrix24: сохраняем события
app.post('/log_deal_event', (req, res) => {
  const data = req.body;

  if (!data || !data.FIELDS) return res.status(400).json({error: 'Нет данных'});

  const dealId = data.FIELDS.ID;
  const stageId = data.FIELDS.STAGE_ID;
  const userId = data.CHANGED_BY.ID;
  const userName = `${data.CHANGED_BY.NAME} ${data.CHANGED_BY.LAST_NAME}`;
  const dateTime = data.FIELDS.TIMESTAMP_X || new Date().toISOString();

  let logs = fs.existsSync(logFile) ? JSON.parse(fs.readFileSync(logFile)) : {};
  if (!logs[dealId]) logs[dealId] = [];

  logs[dealId].push({ stage_id: stageId, who_changed_id: userId, who_changed_name: userName, date_time: dateTime });

  fs.writeFileSync(logFile, JSON.stringify(logs, null, 2));
  res.json({status: 'ok'});
});

// Ручка для HR
app.get('/get_deal_log', (req, res) => {
  const logs = fs.existsSync(logFile) ? JSON.parse(fs.readFileSync(logFile)) : {};
  const result = {};

  for (const dealId in logs) {
    for (const event of logs[dealId]) {
      result[dealId] = result[dealId] || {};
      result[dealId][event.stage_id] = {
        user_id: event.who_changed_id,
        user_name: event.who_changed_name,
        date_time: event.date_time
      };
    }
  }

  res.json(result);
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
