// MidlleWare này sẽ đảm bảo nhiệm vụ quan trọng: lấy và xác thực cái JWT nhận được từ phía FE có hợp lệ hay không
import { StatusCodes } from 'http-status-codes'
import { ACCESS_TOKEN_SECRET_SIGNATURE, JwtProvider } from '~/providers/JwtProvider'

const isAuthorized = async (req, res, next) => {
  // Cách 1: Lấy accessToken nằm trong request cookies phía client — withCredentials trong file authorizeAxios và credentials trong CORS
  // const accessTokenFromCookie = req.cookies?.accessToken
  // if (!accessTokenFromCookie) {
  //   res.status(StatusCodes.UNAUTHORIZED).json({ message: 'Unauthorized! (Token not found)' })
  //   return
  // }
  // Cách 2: Lấy accessToken trong trường hợp phía FE lưu localStorage và gửi lên thông qua header authorization
  const accessTokenFromHeader = req.headers.authorization
  if (!accessTokenFromHeader) {
    res.status(StatusCodes.UNAUTHORIZED).json({ message: 'Unauthorized! (Token Not Found)' })
    return
  }

  try {
    // Bước 01: Thực hiện giải mã token xem nó có hợp lệ hay là không
    const accessTokenDecoded = await JwtProvider.verifyToken
    (
      // accessTokenFromCookie,
      accessTokenFromHeader.substring('Bearer '.length),
      ACCESS_TOKEN_SECRET_SIGNATURE
    )
    // Bước 02: Quan trọng: Nếu như cái token hợp lệ, thì sẽ cần phải lưu thông tin giải mã được vào cái req.jwtDecoded, để sử dụng cho các tầng cần xử lý ở phía sau
    req.jwtDecoded = accessTokenDecoded

    // Bước 03: Cho phép cái request đi tiếp
    next()
  } catch (error) {
    // Nếu cái accessToken nó bị hết hạn (expired) thì mình cần trả về một cái mã lỗi GONE - 410 cho phía FE biết để gọi api refreshToken
    if (error?.message?.includes('jwt expired')) {
      res.status(StatusCodes.GONE).json({ message: 'Need to refresh token.' })
      return
    }
    // Nếu như cái accessToken nó không hợp lệ do bất kỳ điều gì khác vụ hết hạn thì chúng ta cứ thẳng tay trả về mã 401 cho phía FE gọi api sign_out luôn
    res.status(StatusCodes.UNAUTHORIZED).json({ message: 'Unauthorized! Please Login!' })
  }


}
export const authMiddleware = { isAuthorized }