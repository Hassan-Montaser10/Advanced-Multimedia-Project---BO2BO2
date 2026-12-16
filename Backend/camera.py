import cv2

def capture_eye_image():

    cap = cv2.VideoCapture(0)

    if not cap.isOpened():
        print("Error: Cannot open the camera")
        return None

    print("Camera opened successfully!")
    print("Press C to capture image")
    print("Press Q to exit")

    while True:
        ret, frame = cap.read()

        if not ret:
            print("Error: Cannot read frame")
            break

        cv2.imshow("Eye Camera", frame)

        key = cv2.waitKey(30) & 0xFF

        if key == ord('c'):
            captured_image = frame.copy()
            print("Image captured successfully!")

            cv2.imshow("Captured Image", captured_image)

            while True:
                preview_key = cv2.waitKey(0) & 0xFF

                if preview_key == ord('r'):
                    cv2.destroyWindow("Captured Image")
                    print("Retake image")
                    break

                elif preview_key == ord('s'):
                    saved = cv2.imwrite("captured_eye.jpg", captured_image)

                    if saved:
                        print("Image saved successfully!")
                    else:
                        print("Error: Could not save image")

                    cv2.destroyWindow("Captured Image")
                    cap.release()
                    cv2.destroyAllWindows()
                    return captured_image if saved else None

                elif preview_key == ord('q'):
                    break

            if preview_key == ord('q'):
                break

        elif key == ord('q'):
            break

    cap.release()
    cv2.destroyAllWindows()
    return None
# Call the camera function
image = capture_eye_image()

if image is not None:
    print("Camera function returned the image successfully!")
    print("Returned image shape:", image.shape)
else:
    print("No image was returned")