
const payButton = document.getElementById("payBtn");
const paymentStatus = document.getElementById("paymentStatus");

payButton.addEventListener("click", async () => {
  try {
    payButton.disabled = true;
    paymentStatus.textContent = "Creating payment order...";

    // Create order from backend
    const orderResponse = await fetch(
      "http://localhost:5000/api/payments/create-order",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          providerId: "6b2a39b25d7612c43a18b6f2",
          amount: 499,
        }),
      }
    );

    const result = await orderResponse.json();

    if (!orderResponse.ok || !result.success) {
      throw new Error(result.message || "Unable to create order");
    }

    const { orderId, amount, currency, keyId } = result.data;

    const options = {
      key: keyId,
      amount,
      currency,
      name: "Prowider",
      description: "Monthly Provider Subscription",
      order_id: orderId,

      handler: async function (response) {
        try {
          paymentStatus.textContent = "Verifying payment...";

          const verifyResponse = await fetch(
            "http://localhost:5000/api/payments/verify",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            }
          );

          const verifyResult = await verifyResponse.json();

          if (!verifyResponse.ok || !verifyResult.success) {
            throw new Error(
              verifyResult.message || "Payment verification failed"
            );
          }

          paymentStatus.textContent =
            "Payment signature verified successfully!";

          console.log("Payment response:", response);
          console.log("Verification response:", verifyResult);
        } catch (error) {
          paymentStatus.textContent = error.message;
          console.error("Verification error:", error);
        } finally {
          payButton.disabled = false;
        }
      },

      modal: {
        ondismiss: function () {
          paymentStatus.textContent = "Payment window closed.";
          payButton.disabled = false;
        },
      },

      theme: {
        color: "#2563eb",
      },
    };

    const razorpay = new Razorpay(options);

    razorpay.on("payment.failed", function (response) {
      paymentStatus.textContent =
        response.error.description || "Payment failed";

      console.error("Payment failed:", response.error);
      payButton.disabled = false;
    });

    razorpay.open();
  } catch (error) {
    paymentStatus.textContent = error.message;
    console.error("Payment error:", error);
    payButton.disabled = false;
  }
});
