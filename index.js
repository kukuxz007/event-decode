const Web3 = require("web3").Web3; 

// 初始化Web3连接
const web3 = new Web3("https://bsc-dataseed.binance.org/"); // 替换为你的节点URL

// 处理BigInt序列化的辅助函数
function convertBigIntToString(obj) {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj === "bigint") {
    return obj.toString();
  }

  if (Array.isArray(obj)) {
    return obj.map(convertBigIntToString);
  }

  if (typeof obj === "object") {
    const converted = {};
    for (const [key, value] of Object.entries(obj)) {
      converted[key] = convertBigIntToString(value);
    }
    return converted;
  }

  return obj;
}

// 从完整ABI中提取事件定义
function extractEventsFromABI(abi) {
  const events = {};
  abi.forEach((item) => {
    if (item.type === "event") {
      events[item.name] = item;
    }
  });
  return events;
}

// 根据事件签名查找匹配的事件ABI
function findEventBySignature(topics, allEvents) {
  if (!topics || topics.length === 0) {
    return null;
  }

  const eventSignature = topics[0];

  // 遍历所有事件，计算签名并匹配
  for (const [eventName, eventABI] of Object.entries(allEvents)) {
    // 构建事件签名
    const inputTypes = eventABI.inputs.map((input) => input.type).join(",");
    const expectedSignature = web3.utils.sha3(`${eventName}(${inputTypes})`);

    if (eventSignature === expectedSignature) {
      return { eventName, eventABI };
    }
  }

  return null;
}

// 根据topics和data解析事件的函数
function decodeEventFromLog(allABI, topics, data) {
  try {
    // 从完整ABI中提取事件定义
    const allEvents = extractEventsFromABI(allABI);

    // 使用新的查找函数
    const matchedEventInfo = findEventBySignature(topics, allEvents);

    if (!matchedEventInfo) {
      console.log("未找到匹配的事件ABI");
      return null;
    }

    const { eventName, eventABI: matchedEvent } = matchedEventInfo;
    // console.log("matchedEvent", matchedEvent);
    console.log(`解析事件: ${eventName}`);

    // 解码事件数据
    const decodedLog = web3.eth.abi.decodeLog(
      matchedEvent.inputs,
      data,
      topics.slice(1) // 排除事件签名
    );

    return {
      eventName: eventName,
      decodedData: decodedLog,
    };
  } catch (error) {
    console.error("解析事件时出错:", error);
    return null;
  }
}

// 从交易哈希解析所有事件
async function decodeEventsFromTransaction(transactionHash, allABI) {
  try {
    const receipt = await web3.eth.getTransactionReceipt(transactionHash);

    if (!receipt || !receipt.logs || receipt.logs.length === 0) {
      console.log("交易中没有找到事件日志");
      return;
    }

    console.log(`交易哈希: ${transactionHash}`);
    console.log(`合约地址: ${receipt.to}`);
    console.log(`事件数量: ${receipt.logs.length}`);
    console.log("=".repeat(50));

    receipt.logs.forEach((log, index) => {
      console.log(`\n事件 #${index + 1}:`);
      console.log(`地址: ${log.address}`);
      console.log(`Topics: ${JSON.stringify(log.topics, null, 2)}`);
      console.log(`Data: ${log.data}`);

      const decodedEvent = decodeEventFromLog(allABI, log.topics, log.data);
      if (decodedEvent) {
        console.log(`解析结果:`);
        // 转换BigInt为字符串以便JSON序列化
        const convertedEvent = convertBigIntToString(decodedEvent);
        console.log(JSON.stringify(convertedEvent, null, 2));
      }
    });
  } catch (error) {
    console.error("获取交易收据时出错:", error);
  }
}

function decodeSingleEvent(allABI, topics, data) {
  const decodedEvent = decodeEventFromLog(allABI, topics, data);
  if (decodedEvent) {
    console.log(`解析结果:`);
    // 转换BigInt为字符串以便JSON序列化
    let convertedEvent = convertBigIntToString(decodedEvent);
    const filteredData = {};
    if (
      convertedEvent &&
      convertedEvent.decodedData &&
      typeof convertedEvent.decodedData === "object"
    ) {
      const filteredKeys = Object.keys(convertedEvent.decodedData).filter(
        (key) => !/^\d+$/.test(key) && key !== "__length__"
      );
      filteredKeys.forEach((key) => {
        filteredData[key] = convertedEvent.decodedData[key];
      });
      //   console.log("过滤后的字段:", filteredKeys);
      //   console.log("过滤后事件数据:", JSON.stringify(filteredData, null, 2));
    }
    // console.log(Object.keys(convertedEvent.decodedData));
    convertedEvent.decodedData = filteredData;
    decodedEvent.decodedData = filteredData
    console.log(JSON.stringify(convertedEvent, null, 2));
  }

  return decodedEvent;
}

function listAvailableEvents(allABI) {
  const allEvents = extractEventsFromABI(allABI);
  console.log("可用的事件列表:");
  console.log("=".repeat(50));

  Object.entries(allEvents).forEach(([eventName, eventABI]) => {
    const inputTypes = eventABI.inputs.map((input) => input.type).join(",");
    const signature = web3.utils.sha3(`${eventName}(${inputTypes})`);
    console.log(`事件名称: ${eventName}`);
    console.log(`事件签名: ${signature}`);
    console.log(`参数类型: (${inputTypes})`);
    console.log(`参数详情:`);
    eventABI.inputs.forEach((input, index) => {
      console.log(
        `  ${index}: ${input.name} (${input.type}) ${
          input.indexed ? "[indexed]" : ""
        }`
      );
    });
    console.log("-".repeat(30));
  });
}

// 导出函数供其他模块使用
module.exports = {
  web3,
  decodeEventFromLog,
  decodeEventsFromTransaction,
  decodeSingleEvent,
  listAvailableEvents,
  extractEventsFromABI,
  findEventBySignature,
  convertBigIntToString,
};
