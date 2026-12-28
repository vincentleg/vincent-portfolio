// Finds the outline of the person in the original photograph, with the system's own Vision framework. The photograph itself is not changed.
// Usage: swift scripts/portrait/matte.swift public/media/vincent-portrait.png matte.png
import AppKit
import CoreImage
import Vision
let input = CIImage(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1]))!, handler = VNImageRequestHandler(ciImage: input), request = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([request]); let found = request.results!.first!
let mask = CIImage(cvPixelBuffer: try found.generateScaledMaskForImage(forInstances: found.allInstances, from: handler))
try CIContext().writePNGRepresentation(of: mask, to: URL(fileURLWithPath: CommandLine.arguments[2]), format: .L8, colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!)
