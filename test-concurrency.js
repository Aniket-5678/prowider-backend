
const API_URL = "http://127.0.0.1:5000/api/leads";

const serviceId = "6b2a39b25d7612c43a18b6ef"; // S1 Packers and Movers

const requests = Array.from({ length: 20 }, (_, index) => ({
  customerName: `Concurrency Test ${index + 1}`,
  mobileNumber: String(9000000000 + index + 1),
  city: "Thane",
  service: serviceId,
  description: `Concurrency testing enquiry ${index + 1}`,
}));

const runTest = async () => {
  console.log("Starting 20 simultaneous lead requests...\n");
  console.log("API URL:", API_URL);

  const results = await Promise.all(
    requests.map(async (lead, index) => {
      try {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(lead),
        });

        const data = await response.json();

        return {
          request: index + 1,
          status: response.status,
          success: data.success,
          allocationStatus: data.data?.allocationStatus || "Unknown",
          message:
            data.message ||
            data.allocation?.message ||
            "",
        };
      } catch (error) {
        console.error(
          `Request ${index + 1} Error:`,
          error.cause || error
        );

        return {
          request: index + 1,
          status: "ERROR",
          success: false,
          allocationStatus: "Unknown",
          message: error.cause?.message || error.message,
          errorCode: error.cause?.code || "UNKNOWN",
        };
      }
    })
  );

  console.log("\nConcurrency Test Results:");
  console.table(results);

  const successful = results.filter(
    (item) => item.status === 201
  );

  const failed = results.filter(
    (item) => item.status !== 201
  );

  const allocated = results.filter(
    (item) => item.allocationStatus === "allocated"
  );

  const pending = results.filter(
    (item) => item.allocationStatus === "pending"
  );

  console.log("\n========== TEST SUMMARY ==========");
  console.log("Total requests:", results.length);
  console.log("Successful API responses:", successful.length);
  console.log("Failed API responses:", failed.length);
  console.log("Allocated leads:", allocated.length);
  console.log("Pending leads:", pending.length);
  console.log("==================================");
};

runTest();
