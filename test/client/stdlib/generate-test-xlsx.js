import { writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
// eslint-disable-next-line import/no-named-as-default-member
import Excel from "exceljs";

const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  // eslint-disable-next-line import/no-named-as-default-member
  const workbook = new Excel.Workbook();

  // Sheet 1: 第一个工作表（默认读取）
  const sheet1 = workbook.addWorksheet("First Sheet");
  sheet1.columns = [
    { header: "Name", key: "name", width: 20 },
    { header: "Age", key: "age", width: 10 },
    { header: "Active", key: "active", width: 10 }
  ];
  sheet1.addRow({ name: "Alice", age: 30, active: true });
  sheet1.addRow({ name: "Bob", age: 25, active: false });
  sheet1.addRow({ name: "Charlie", age: 35, active: true });

  // Sheet 2: 日期列测试
  const sheet2 = workbook.addWorksheet("Dates");
  sheet2.columns = [
    { header: "Event", key: "event", width: 20 },
    { header: "Date", key: "date", width: 20 },
    { header: "Timestamp", key: "timestamp", width: 25 }
  ];
  sheet2.addRow({ event: "Start", date: new Date(2024, 0, 1), timestamp: new Date(2024, 0, 1, 9, 0, 0) });
  sheet2.addRow({ event: "Middle", date: new Date(2024, 5, 15), timestamp: new Date(2024, 5, 15, 14, 30, 0) });
  sheet2.addRow({ event: "End", date: new Date(2024, 11, 31), timestamp: new Date(2024, 11, 31, 23, 59, 59) });

  // Sheet 3: 公式测试
  const sheet3 = workbook.addWorksheet("Formulas");
  sheet3.columns = [
    { header: "A", key: "a", width: 10 },
    { header: "B", key: "b", width: 10 },
    { header: "Sum", key: "sum", width: 15 },
    { header: "Product", key: "product", width: 15 },
    { header: "Error", key: "error", width: 15 }
  ];
  sheet3.addRow({ a: 10, b: 20, sum: { formula: "A2+B2", result: 30 }, product: { formula: "A2*B2", result: 200 }, error: { formula: "1/0", result: { error: "#DIV/0!" } } });
  sheet3.addRow({ a: 5, b: 3, sum: { formula: "A3+B3", result: 8 }, product: { formula: "A3*B3", result: 15 }, error: { formula: "SQRT(-1)", result: { error: "#NUM!" } } });
  sheet3.addRow({ a: 7, b: 8, sum: { formula: "A4+B4", result: 15 }, product: { formula: "A4*B4", result: 56 }, error: { formula: "VLOOKUP(1,A:A,1,0)", result: { error: "#N/A" } } });

  // Sheet 4: 空工作表
  workbook.addWorksheet("Empty Sheet");

  // Sheet 5: 额外的公式测试（使用普通公式）
  const sheet5 = workbook.addWorksheet("More Formulas");
  sheet5.getCell("A1").value = "Value 1";
  sheet5.getCell("B1").value = "Value 2";
  sheet5.getCell("C1").value = "Sum";
  sheet5.getCell("A2").value = 1;
  sheet5.getCell("B2").value = 2;
  sheet5.getCell("C2").value = { formula: "A2+B2", result: 3 };
  sheet5.getCell("A3").value = 3;
  sheet5.getCell("B3").value = 4;
  sheet5.getCell("C3").value = { formula: "A3+B3", result: 7 };

  // Sheet 6: 富文本测试
  const sheet6 = workbook.addWorksheet("Rich Text");
  sheet6.getCell("A1").value = {
    richText: [
      { text: "Hello ", font: { bold: false } },
      { text: "World", font: { bold: true } }
    ]
  };
  sheet6.getCell("A2").value = {
    text: "Link to example",
    hyperlink: "https://example.com"
  };

  const buffer = await workbook.xlsx.writeBuffer();
  const outputPath = resolve(__dirname, "test-multi-sheet.xlsx");
  writeFileSync(outputPath, Buffer.from(buffer));
  
  console.log(`Test XLSX file created at: ${outputPath}`);
}

main().catch(console.error);
