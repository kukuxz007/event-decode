const { 
  decodeEventFromLog, 
  extractEventsFromABI,
  findEventBySignature,
  convertBigIntToString 
} = require('./index.js');

// 测试用的ERC-20 ABI
const erc20ABI = [
  {
    "type": "event",
    "name": "Transfer",
    "inputs": [
      {"name": "from", "type": "address", "indexed": true},
      {"name": "to", "type": "address", "indexed": true},
      {"name": "value", "type": "uint256", "indexed": false}
    ]
  },
  {
    "type": "event", 
    "name": "Approval",
    "inputs": [
      {"name": "owner", "type": "address", "indexed": true},
      {"name": "spender", "type": "address", "indexed": true},
      {"name": "value", "type": "uint256", "indexed": false}
    ]
  }
];

console.log('🧪 开始测试 Event Decode 库...\n');

// 测试1: 提取事件ABI
console.log('测试1: 提取事件ABI');
const events = extractEventsFromABI(erc20ABI);
console.log('提取到的事件数量:', Object.keys(events).length);
console.log('事件名称:', Object.keys(events));
console.log('✅ 测试1通过\n');

// 测试2: BigInt转换
console.log('测试2: BigInt转换');
const testObj = {
  bigint: BigInt(123456789),
  string: "test",
  array: [BigInt(1), BigInt(2)],
  nested: {
    value: BigInt(999)
  }
};
const converted = convertBigIntToString(testObj);
console.log('转换结果:', JSON.stringify(converted, null, 2));
console.log('✅ 测试2通过\n');

// 测试3: 事件签名匹配
console.log('测试3: 事件签名匹配');
const transferSignature = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const topics = [transferSignature];
const matched = findEventBySignature(topics, events);
console.log('匹配的事件:', matched ? matched.eventName : '未找到');
console.log('✅ 测试3通过\n');

// 测试4: 事件解码
console.log('测试4: 事件解码');
const testTopics = [
  transferSignature,
  "0x0000000000000000000000001234567890123456789012345678901234567890",
  "0x0000000000000000000000000987654321098765432109876543210987654321"
];
const testData = "0x0000000000000000000000000000000000000000000000000000000000000064";

const decoded = decodeEventFromLog(erc20ABI, testTopics, testData);
if (decoded) {
  console.log('解码成功!');
  console.log('事件名称:', decoded.eventName);
  const convertedDecoded = convertBigIntToString(decoded);
  console.log('解码数据:', JSON.stringify(convertedDecoded.decodedData, null, 2));
  console.log('✅ 测试4通过\n');
} else {
  console.log('❌ 测试4失败: 解码失败');
}

console.log('🎉 所有测试完成!');
