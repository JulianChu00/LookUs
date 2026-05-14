'use strict';
const uniPush = uniCloud.getPushManager({ appId: "__UNI__D8AA410" });

exports.main = async (event, context) => {
  // --- 新增日志 ---
  console.log("1. 收到原始 Body:", event.body);

  let record = {};
  try {
    const payload = JSON.parse(event.body);
    record = payload.record;
    console.log("2. 解析出的 record:", record);
  } catch (e) {
    console.error("解析 JSON 失败:", e);
  }

  if (!record || !record.receiver_cid) {
    console.error("错误：未找到 receiver_cid");
    return { status: "error", msg: "no cid" };
  }

  // --- 执行推送 ---
  try {
    const res = await uniPush.sendMessage({
      "push_clientid": record.receiver_cid,
      "title": record.title || "新消息",
      "content": record.content || "发来了一张新照片",
      "request_id": Date.now().toString(),
	  "force_notification":true,
      // ... 其他配置
    });
    console.log("3. UniPush 返回结果:", res); // 这里最重要
    return res;
  } catch (err) {
    console.error("4. UniPush 发送崩溃:", err);
    return err;
  }
};