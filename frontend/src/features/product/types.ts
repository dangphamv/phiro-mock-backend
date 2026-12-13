export interface Frame {
  index: number
  angle: number
  /** Ready to use in `<img src>` (resolved against the API origin). */
  url: string
  width: number
  height: number
}

export interface ProductFrames {
  product_id: string
  frames: Frame[]
}
