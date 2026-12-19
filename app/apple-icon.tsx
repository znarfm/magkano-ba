import { ImageResponse } from "next/og"

export const size = {
  width: 180,
  height: 180,
}
export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#171816",
        color: "#6ee7b7",
        fontSize: "108px",
        fontWeight: 800,
        fontFamily: "sans-serif",
      }}
    >
      ₱
    </div>,
    {
      ...size,
    }
  )
}
